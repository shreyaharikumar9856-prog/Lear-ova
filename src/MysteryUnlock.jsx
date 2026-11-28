import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";
import "./MysteryUnlock.css";

const LEAGUE_META = {
  Bronze: { emoji: "🥉", min: 0, next: 100, color: "#b8794b" },
  Silver: { emoji: "🥈", min: 100, next: 200, color: "#858d9a" },
  Gold: { emoji: "🥇", min: 200, next: 300, color: "#d49a24" },
  Diamond: { emoji: "💎", min: 300, next: null, color: "#398ccb" },
};
const PALETTE = ["#f7b7d2", "#f7d98c", "#b8e7d7", "#b9c8f5", "#d6b9ed", "#ffd2a6", "#c9e4f6", "#f3c6b5"];

function getRiyadhDateParts() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  return Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
}

function getWeekStartLocal() {
  const parts = getRiyadhDateParts();
  const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

function getMonthStartLocal() {
  const parts = getRiyadhDateParts();
  return `${parts.year}-${parts.month}-01`;
}

function getLeague(coins) {
  if (coins >= 300) return "Diamond";
  if (coins >= 200) return "Gold";
  if (coins >= 100) return "Silver";
  return "Bronze";
}

function getRewardEmoji(type) {
  return ({
    coins: "🪙",
    digital_badge: "🏅",
    extra_game: "🎮",
    homework_extension: "📅",
    holiday_pass: "🏝️",
    surprise: "🎉",
    other: "🎁",
  }[type] || "🎁");
}

export default function MysteryUnlock({ user }) {
  const [student, setStudent] = useState(null);
  const [coins, setCoins] = useState(0);
  const [league, setLeague] = useState("Bronze");
  const [rewards, setRewards] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState("");
  const [wonReward, setWonReward] = useState(null);
  const [rotation, setRotation] = useState(0);

  const currentWeek = getWeekStartLocal();
  const hasSpun = history.some((item) => item.week_start === currentWeek);
  const eligible = league !== "Bronze";
  const leagueMeta = LEAGUE_META[league];

  const wheelBackground = useMemo(() => {
    if (!rewards.length) return "conic-gradient(#eee 0deg 360deg)";
    const step = 360 / rewards.length;
    const stops = rewards.map((_, index) => `${PALETTE[index % PALETTE.length]} ${index * step}deg ${(index + 1) * step}deg`);
    return `conic-gradient(from 0deg, ${stops.join(", ")})`;
  }, [rewards]);

  const loadRewards = useCallback(async () => {
    if (!user?.id) {
      setMessage("Please log in to view your rewards.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setMessage("");

    try {
      const { data: studentData, error: studentError } = await supabase
        .from("students")
        .select("id, full_name")
        .eq("user_id", user.id)
        .maybeSingle();

      if (studentError) throw studentError;
      if (!studentData) throw new Error("Your student profile could not be found.");
      setStudent(studentData);

      const [transactionResult, historyResult] = await Promise.all([
        supabase
          .from("coin_transactions")
          .select("coins, transaction_type")
          .eq("student_id", studentData.id)
          .eq("month_start", getMonthStartLocal()),
        supabase
          .from("mystery_unlock_spins")
          .select("id, reward_id, league, reward_name, reward_type, coins_awarded, spun_at, week_start, approval_status, teacher_note")
          .eq("student_id", studentData.id)
          .order("spun_at", { ascending: false })
          .limit(20),
      ]);
      if (transactionResult.error) throw transactionResult.error;
      if (historyResult.error) throw historyResult.error;

      const balance = (transactionResult.data || []).reduce((total, item) => {
        const value = Number(item.coins) || 0;
        return total + (item.transaction_type === "Earned" ? value : -value);
      }, 0);
      const safeBalance = Math.max(0, balance);
      const activeLeague = getLeague(safeBalance);
      setCoins(safeBalance);
      setLeague(activeLeague);
      setHistory(historyResult.data || []);

      if (activeLeague !== "Bronze") {
        const { data: rewardData, error: rewardError } = await supabase
          .from("mystery_unlock_rewards")
          .select("id, league, reward_name, description, reward_type, coins_awarded, weight, sort_order, requires_approval")
          .eq("league", activeLeague)
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true });
        if (rewardError) throw rewardError;
        setRewards(rewardData || []);
      } else {
        setRewards([]);
      }
    } catch (error) {
      console.error("Unable to load Mystery Unlock:", error);
      setMessage(error.message || "Your rewards couldn't be loaded. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { loadRewards(); }, [loadRewards]);

  async function handleSpin() {
    if (!student || !eligible || spinning || hasSpun || rewards.length === 0) return;
    setMessage("");
    setWonReward(null);
    setSpinning(true);

    // Supabase chooses and records the prize; the wheel is only the visual reveal.
    const { data, error } = await supabase.rpc("spin_mystery_unlock");
    if (error) {
      console.error("Mystery spin failed:", error);
      setSpinning(false);
      setMessage(error.message || "The spin couldn't be completed. Please try again.");
      return;
    }
    if (!data?.ok) {
      setSpinning(false);
      setMessage(data?.message || "Your spin is unavailable right now.");
      await loadRewards();
      return;
    }

    const won = data.reward || {};
    const rewardIndex = rewards.findIndex((item) => String(item.id) === String(data.reward_id));
    const index = rewardIndex >= 0 ? rewardIndex : Math.max(0, rewards.findIndex((item) => item.reward_name === won.reward_name));
    const step = 360 / Math.max(1, rewards.length);
    const centerAngle = index * step + step / 2;
    const currentAngle = ((rotation % 360) + 360) % 360;
    const alignment = (360 - centerAngle - currentAngle + 360) % 360;
    setRotation((previous) => previous + (5 + Math.floor(Math.random() * 3)) * 360 + alignment);

    window.setTimeout(async () => {
      setWonReward({ ...won, approval_status: data.approval_status, league: data.league || league });
      setSpinning(false);
      setMessage(won.coins_awarded > 0
        ? `${won.coins_awarded} coins have been added to your balance!`
        : data.approval_status === "pending"
          ? "Your surprise is recorded and waiting for teacher approval."
          : "Your surprise has been recorded!");
      await loadRewards();
    }, 4200);
  }

  if (loading) return <section className="mystery-unlock"><p>Loading your Mystery Unlock...</p></section>;
  if (!student) return <section className="mystery-unlock"><h2>🎁 Mystery Unlock</h2><p>{message || "Student profile not found."}</p></section>;

  const progress = league === "Diamond" ? 100 : Math.min(100, ((coins - leagueMeta.min) / ((leagueMeta.next || 300) - leagueMeta.min)) * 100);

  return (
    <section className="mystery-unlock">
      <div className="mystery-header">
        <div>
          <span className="mystery-kicker">A LITTLE SURPRISE EVERY WEEK</span>
          <h2>🎁 Mystery Unlock</h2>
          <p>Spin the wheel and discover a reward made for your league!</p>
        </div>
        <div className="mystery-week-pill">✨ One spin per week</div>
      </div>

      <div className="mystery-current-league">
        <span>{leagueMeta.emoji}</span>
        <div><small>YOUR CURRENT LEAGUE</small><strong style={{ color: leagueMeta.color }}>{league}</strong><p>{coins} coins this month</p></div>
        {leagueMeta.next && <div className="mystery-league-progress"><div><span style={{ width: `${progress}%` }} /></div><small>{Math.max(0, leagueMeta.next - coins)} coins to {league === "Bronze" ? "Silver" : league === "Silver" ? "Gold" : "Diamond"}</small></div>}
      </div>

      {!eligible ? (
        <div className="mystery-locked-card"><span>🔒</span><h3>Mystery Unlock opens at Silver League!</h3><p>Keep earning coins. You need {Math.max(0, 100 - coins)} more coins to unlock your first weekly surprise.</p><div className="mystery-lock-progress"><span style={{ width: `${Math.min(100, coins)}%` }} /></div></div>
      ) : (
        <div className="mystery-main-card">
          <div className="mystery-wheel-area">
            <div className="mystery-pointer">▼</div>
            <div className={`mystery-wheel ${spinning ? "is-spinning" : ""}`} style={{ transform: `rotate(${rotation}deg)`, background: wheelBackground, "--mystery-segment": `${360 / Math.max(1, rewards.length)}deg` }} aria-label={`${league} League mystery reward wheel`}>
              {rewards.map((reward, index) => {
                const step = 360 / rewards.length;
                const angle = index * step + step / 2;
                return <span key={reward.id} className="wheel-label" style={{ top: "50%", left: "50%", transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${Math.min(118, 145 - rewards.length * 3)}px) rotate(${-angle}deg)` }}>{getRewardEmoji(reward.reward_type)}</span>;
              })}
              <div className="wheel-center">🎁</div>
            </div>
          </div>
          <div className="mystery-action-area">
            <span className="mystery-sparkle">✦ ✧ ✦</span>
            <h3>{wonReward ? "You unlocked a surprise!" : "Ready for your surprise?"}</h3>
            <p>{wonReward ? wonReward.reward_name : `Your ${league} League wheel has ${rewards.length} surprises waiting.`}</p>
            <button className="mystery-spin-button" type="button" onClick={handleSpin} disabled={spinning || hasSpun || rewards.length === 0}>
              {spinning ? "Spinning..." : hasSpun ? "Come back next week" : rewards.length ? "🎡 SPIN THE WHEEL" : "No rewards available"}
            </button>
            {wonReward && <div className="mystery-won-reward"><span>{getRewardEmoji(wonReward.reward_type)}</span><strong>{wonReward.reward_name}</strong>{wonReward.coins_awarded > 0 && <b>+{wonReward.coins_awarded} coins</b>}<small>{wonReward.approval_status === "pending" ? "Waiting for teacher approval" : "Reward recorded"}</small></div>}
            {message && <p className="mystery-message" role="status">{message}</p>}
            {hasSpun && !wonReward && <p className="mystery-message">Your weekly surprise has been claimed. See you next week! 💜</p>}
          </div>
        </div>
      )}

      {eligible && <div className="mystery-rewards-info"><h3>Possible {league} League surprises</h3><div className="mystery-reward-grid">{rewards.map((reward) => <div key={reward.id}><span>{getRewardEmoji(reward.reward_type)}</span><strong>{reward.reward_name}</strong><small>{reward.description || (reward.requires_approval ? "Teacher approval required" : "Instant reward")}</small></div>)}</div></div>}

      <div className="mystery-history">
        <h3>🧾 Your recent surprises</h3>
        {history.length === 0 ? <p>No surprises yet. Your first spin is waiting! 🌟</p> : history.map((item) => (
          <div className="mystery-history-row" key={item.id}>
            <span>{getRewardEmoji(item.reward_type)}</span>
            <div><strong>{item.reward_name}</strong><small>{item.league} League • {new Date(item.spun_at).toLocaleDateString()}</small>{item.teacher_note && <small>Teacher note: {item.teacher_note}</small>}</div>
            <b className={`mystery-history-status ${item.approval_status || "pending"}`}>{(item.approval_status || "pending").replaceAll("_", " ")}</b>
            {item.coins_awarded > 0 && <b>+{item.coins_awarded} coins</b>}
          </div>
        ))}
      </div>
    </section>
  );
}
