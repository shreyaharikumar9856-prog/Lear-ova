import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import "./MysteryUnlock.css";
 
const getUtcWeekStart = () => {
  const now = new Date();
  const day = now.getUTCDay();
  const mondayOffset = (day + 6) % 7;
  now.setUTCDate(now.getUTCDate() - mondayOffset);
  now.setUTCHours(0, 0, 0, 0);
  return now.toISOString().slice(0, 10);
};

const rewardEmoji = (type) => ({
  coins: "🪙",
  digital_badge: "🏅",
  extra_game: "🎮",
  homework_extension: "📅",
  holiday_pass: "🏝️",
  surprise: "🎉",
}[type] || "🎁");

export default function MysteryUnlock({ user }) {
  const [studentId, setStudentId] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState("");
  const [wonReward, setWonReward] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [hasSpun, setHasSpun] = useState(false);

  const loadRewards = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (studentError || !student) {
      console.error("Unable to load Mystery Rewards student:", studentError);
      setMessage("We couldn't load your student profile. Please try again later.");
      setLoading(false);
      return;
    }

    setStudentId(student.id);
    const { data, error } = await supabase
      .from("mystery_unlock_spins")
      .select("id, reward_name, reward_type, coins_awarded, spun_at, week_start")
      .eq("student_id", student.id)
      .order("spun_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Unable to load Mystery Rewards history:", error);
      setMessage("Your reward history couldn't be loaded. Please refresh.");
    } else {
      const rows = data || [];
      setHistory(rows);
      setHasSpun(rows.some((row) => row.week_start === getUtcWeekStart()));
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadRewards();
  }, [loadRewards]);

  const handleSpin = async () => {
    if (!studentId || spinning || hasSpun) return;
    setMessage("");
    setWonReward(null);
    setSpinning(true);

    // The database chooses and records the prize; the wheel animation is visual only.
    const { data, error } = await supabase.rpc("spin_mystery_unlock");

    if (error) {
      console.error("Mystery spin failed:", error);
      setSpinning(false);
      setMessage("The spin couldn't be completed. Please try again.");
      return;
    }

    if (!data?.ok) {
      setSpinning(false);
      setHasSpun(true);
      setMessage(data?.message || "You've already used this week's spin. Come back next week!");
      await loadRewards();
      return;
    }

    const rewardOrder = ["coins", "digital_badge", "extra_game", "homework_extension", "holiday_pass", "surprise"];
    const rewardIndex = Math.max(0, rewardOrder.indexOf(data.reward?.reward_type));
    const targetAngle = (360 - rewardIndex * 60) % 360;
    const extraTurns = 5 + Math.floor(Math.random() * 3);
    setRotation((current) => {
      const currentAngle = ((current % 360) + 360) % 360;
      const alignment = (targetAngle - currentAngle + 360) % 360;
      return current + extraTurns * 360 + alignment;
    });

    window.setTimeout(async () => {
      setWonReward(data.reward);
      setHasSpun(true);
      setSpinning(false);
      setMessage(data.reward?.coins_awarded
        ? `${data.reward.coins_awarded} coins have been added to your balance!`
        : "Your surprise is recorded. Ask your teacher if it needs approval!");
      await loadRewards();
    }, 4200);
  };

  return (
    <section className="mystery-unlock">
      <div className="mystery-header">
        <div>
          <span className="mystery-kicker">A LITTLE SURPRISE EVERY WEEK</span>
          <h2>🎁 Mystery Unlock</h2>
          <p>Spin the wheel and discover your weekly surprise!</p>
        </div>
        <div className="mystery-week-pill">✨ 1 spin per week</div>
      </div>

      <div className="mystery-main-card">
        <div className="mystery-wheel-area">
          <div className="mystery-pointer">▼</div>
          <div
            className={`mystery-wheel ${spinning ? "is-spinning" : ""}`}
            style={{ transform: `rotate(${rotation}deg)` }}
            aria-label="Mystery reward wheel"
          >
            <span className="wheel-label label-one">🪙</span>
            <span className="wheel-label label-two">🏅</span>
            <span className="wheel-label label-three">🎮</span>
            <span className="wheel-label label-four">📅</span>
            <span className="wheel-label label-five">🏝️</span>
            <span className="wheel-label label-six">🎉</span>
            <div className="wheel-center">🎁</div>
          </div>
        </div>

        <div className="mystery-action-area">
          <span className="mystery-sparkle">✦ ✧ ✦</span>
          <h3>{wonReward ? "You unlocked a surprise!" : "Ready for your surprise?"}</h3>
          <p>{wonReward ? wonReward.reward_name : "You never know what you might win. Give the wheel a spin!"}</p>
          <button
            className="mystery-spin-button"
            type="button"
            onClick={handleSpin}
            disabled={loading || spinning || hasSpun || !studentId}
          >
            {loading ? "Loading..." : spinning ? "Spinning..." : hasSpun ? "Come back next week" : "🎡 SPIN THE WHEEL"}
          </button>
          {wonReward && (
            <div className="mystery-won-reward">
              <span>{rewardEmoji(wonReward.reward_type)}</span>
              <strong>{wonReward.reward_name}</strong>
              {wonReward.coins_awarded > 0 && <b>+{wonReward.coins_awarded} coins</b>}
            </div>
          )}
          {message && <p className="mystery-message" role="status">{message}</p>}
          {!wonReward && hasSpun && <p className="mystery-message">Your weekly surprise has been claimed. See you next week! 💜</p>}
        </div>
      </div>

      <div className="mystery-rewards-info">
        <h3>Possible surprises</h3>
        <div className="mystery-reward-grid">
          <div><span>🪙</span><strong>Bonus Coins</strong><small>Added to your coin balance</small></div>
          <div><span>🏅</span><strong>Digital Badge</strong><small>A little achievement</small></div>
          <div><span>🎮</span><strong>Extra Game</strong><small>A bonus game session</small></div>
          <div><span>📅</span><strong>Homework Extension</strong><small>Teacher approval required</small></div>
          <div><span>🏝️</span><strong>Holiday Pass</strong><small>Teacher approval required</small></div>
          <div><span>🎉</span><strong>Mystery Surprise</strong><small>A special digital treat</small></div>
        </div>
      </div>

      <div className="mystery-history">
        <h3>🧾 Your recent surprises</h3>
        {loading ? <p>Loading your rewards...</p> : history.length === 0 ? (
          <p>No surprises yet. Your first spin is waiting! 🌟</p>
        ) : history.map((item) => (
          <div className="mystery-history-row" key={item.id}>
            <span>{rewardEmoji(item.reward_type)}</span>
            <div><strong>{item.reward_name}</strong><small>{new Date(item.spun_at).toLocaleDateString()}</small></div>
            {item.coins_awarded > 0 && <b>+{item.coins_awarded} coins</b>}
          </div>
        ))}
      </div>
    </section>
  );
}
