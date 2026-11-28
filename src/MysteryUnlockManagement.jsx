import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";
import "./MysteryUnlockManagement.css";

const LEAGUES = ["Silver", "Gold", "Diamond"];
const REWARD_TYPES = [
  ["coins", "Bonus coins"],
  ["digital_badge", "Digital badge"],
  ["extra_game", "Extra game"],
  ["homework_extension", "Homework extension"],
  ["holiday_pass", "Holiday / class pass"],
  ["surprise", "Mystery surprise"], 
  ["other", "Other"],
];

const EMPTY_FORM = {
  league: "Silver",
  reward_name: "",
  description: "",
  reward_type: "surprise",
  coins_awarded: 0,
  weight: 1,
  requires_approval: true,
  is_active: true,
};

const STATUS_OPTIONS = [
  ["pending", "Pending approval"],
  ["approved", "Approved"],
  ["delivered", "Delivered"],
  ["rejected", "Rejected"],
  ["not_required", "No approval required"],
];

export default function MysteryUnlockManagement() {
  const [rewards, setRewards] = useState([]);
  const [spins, setSpins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filterLeague, setFilterLeague] = useState("All");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [statusNotes, setStatusNotes] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    const [rewardResult, spinResult] = await Promise.all([
      supabase
        .from("mystery_unlock_rewards")
        .select("*")
        .order("league", { ascending: true })
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true }),
      supabase
        .from("mystery_unlock_spins")
        .select("id, student_id, week_start, league, reward_name, reward_type, coins_awarded, spun_at, approval_status, teacher_note, student:students(full_name)")
        .order("spun_at", { ascending: false })
        .limit(500),
    ]);

    const failed = rewardResult.error || spinResult.error;
    if (failed) {
      setError(failed.message);
      setRewards([]);
      setSpins([]);
    } else {
      setRewards(rewardResult.data || []);
      setSpins(spinResult.data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filteredRewards = useMemo(
    () => filterLeague === "All" ? rewards : rewards.filter((item) => item.league === filterLeague),
    [filterLeague, rewards]
  );

  const stats = useMemo(() => ({
    totalSpins: spins.length,
    pending: spins.filter((item) => item.approval_status === "pending").length,
    silver: spins.filter((item) => item.league === "Silver").length,
    gold: spins.filter((item) => item.league === "Gold").length,
    diamond: spins.filter((item) => item.league === "Diamond").length,
  }), [spins]);

  function changeForm(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function startEdit(reward) {
    setEditingId(reward.id);
    setForm({
      league: reward.league,
      reward_name: reward.reward_name || "",
      description: reward.description || "",
      reward_type: reward.reward_type || "surprise",
      coins_awarded: Number(reward.coins_awarded || 0),
      weight: Number(reward.weight || 1),
      requires_approval: Boolean(reward.requires_approval),
      is_active: Boolean(reward.is_active),
    });
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function saveReward(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      ...form,
      reward_name: form.reward_name.trim(),
      description: form.description.trim() || null,
      coins_awarded: form.reward_type === "coins" ? Math.max(0, Number(form.coins_awarded) || 0) : 0,
      weight: Math.max(1, Math.min(100, Number(form.weight) || 1)),
    };

    const result = editingId
      ? await supabase.from("mystery_unlock_rewards").update(payload).eq("id", editingId)
      : await supabase.from("mystery_unlock_rewards").insert(payload);

    if (result.error) {
      setError(result.error.message);
    } else {
      setNotice(editingId ? "Surprise updated." : "New surprise added.");
      resetForm();
      await loadData();
    }
    setSaving(false);
  }

  async function toggleActive(reward) {
    const { error: updateError } = await supabase
      .from("mystery_unlock_rewards")
      .update({ is_active: !reward.is_active })
      .eq("id", reward.id);
    if (updateError) setError(updateError.message);
    else await loadData();
  }

  async function deleteReward(reward) {
    const confirmed = window.confirm(`Delete “${reward.reward_name}” from the ${reward.league} reward list? Past spin history will remain.`);
    if (!confirmed) return;
    const { error: deleteError } = await supabase
      .from("mystery_unlock_rewards")
      .delete()
      .eq("id", reward.id);
    if (deleteError) setError(deleteError.message);
    else {
      if (editingId === reward.id) resetForm();
      await loadData();
    }
  }

  async function updateSpinStatus(spin, status) {
    setError("");
    const note = (statusNotes[spin.id] ?? spin.teacher_note ?? "").trim();
    const { data: authData } = await supabase.auth.getUser();
    const { error: updateError } = await supabase
      .from("mystery_unlock_spins")
      .update({
        approval_status: status,
        teacher_note: note || null,
        status_updated_at: new Date().toISOString(),
        status_updated_by: authData?.user?.id || null,
      })
      .eq("id", spin.id);

    if (updateError) setError(updateError.message);
    else {
      setNotice(`Updated ${spin.student?.full_name || "student"}'s reward status.`);
      await loadData();
    }
  }

  return (
    <div className="mystery-admin">
      <header className="mystery-admin-header">
        <div>
          <span>LEARÑOVA • TEACHER CONTROLS</span>
          <h2>🎁 Mystery Unlock Management</h2>
          <p>Manage league prize pools and monitor every student's weekly spin.</p>
        </div>
        <button type="button" onClick={loadData} className="mystery-admin-refresh">↻ Refresh</button>
      </header>

      {error && <p className="mystery-admin-alert error" role="alert">{error}</p>}
      {notice && <p className="mystery-admin-alert success" role="status">{notice}</p>}

      <section className="mystery-admin-stats">
        <article><span>🎡</span><small>Total spins recorded</small><strong>{loading ? "—" : stats.totalSpins}</strong></article>
        <article><span>⏳</span><small>Awaiting approval</small><strong>{loading ? "—" : stats.pending}</strong></article>
        <article><span>🥈</span><small>Silver spins</small><strong>{loading ? "—" : stats.silver}</strong></article>
        <article><span>🥇</span><small>Gold + Diamond spins</small><strong>{loading ? "—" : stats.gold + stats.diamond}</strong></article>
      </section>

      <section className="mystery-admin-panel">
        <div className="mystery-admin-panel-heading">
          <div><h3>{editingId ? "✏️ Edit surprise" : "➕ Add a surprise"}</h3><p>Each league has a separate prize pool. Weight controls relative chance, not a guaranteed percentage.</p></div>
        </div>
        <form className="mystery-reward-form" onSubmit={saveReward}>
          <label>Eligible league<select value={form.league} onChange={(e) => changeForm("league", e.target.value)}>{LEAGUES.map((league) => <option key={league}>{league}</option>)}</select></label>
          <label>Reward name<input value={form.reward_name} onChange={(e) => changeForm("reward_name", e.target.value)} placeholder="e.g. 15 Bonus Coins" maxLength={90} required /></label>
          <label>Reward type<select value={form.reward_type} onChange={(e) => changeForm("reward_type", e.target.value)}>{REWARD_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          {form.reward_type === "coins" && <label>Coins to award<input type="number" min="1" max="500" value={form.coins_awarded} onChange={(e) => changeForm("coins_awarded", e.target.value)} required /></label>}
          <label>Weight (1–100)<input type="number" min="1" max="100" value={form.weight} onChange={(e) => changeForm("weight", e.target.value)} required /></label>
          <label className="mystery-form-wide">Description<textarea rows="2" value={form.description} onChange={(e) => changeForm("description", e.target.value)} placeholder="Explain what the student has won." /></label>
          <label className="mystery-check"><input type="checkbox" checked={form.reward_type === "coins" ? false : form.requires_approval} disabled={form.reward_type === "coins"} onChange={(e) => changeForm("requires_approval", e.target.checked)} /> Teacher approval required</label>
          <label className="mystery-check"><input type="checkbox" checked={form.is_active} onChange={(e) => changeForm("is_active", e.target.checked)} /> Include in the wheel</label>
          <div className="mystery-form-actions"><button disabled={saving} type="submit">{saving ? "Saving..." : editingId ? "Save changes" : "Add surprise"}</button>{editingId && <button type="button" className="secondary" onClick={resetForm}>Cancel edit</button>}</div>
        </form>
      </section>

      <section className="mystery-admin-panel">
        <div className="mystery-admin-panel-heading mystery-admin-filter-heading">
          <div><h3>🎀 Reward lists</h3><p>Turn prizes on or off without deleting their history.</p></div>
          <select value={filterLeague} onChange={(e) => setFilterLeague(e.target.value)} aria-label="Filter reward list by league"><option>All</option>{LEAGUES.map((league) => <option key={league}>{league}</option>)}</select>
        </div>
        {loading ? <p>Loading reward lists...</p> : filteredRewards.length === 0 ? <p>No rewards in this league yet. Add one above.</p> : (
          <div className="mystery-admin-reward-grid">
            {filteredRewards.map((reward) => (
              <article key={reward.id} className={`mystery-admin-reward-card ${!reward.is_active ? "inactive" : ""}`}>
                <div className="mystery-reward-card-top"><span>{reward.league === "Silver" ? "🥈" : reward.league === "Gold" ? "🥇" : "💎"} {reward.league}</span><b>{reward.is_active ? "Active" : "Paused"}</b></div>
                <h4>{reward.reward_name}</h4>
                <p>{reward.description || REWARD_TYPES.find(([value]) => value === reward.reward_type)?.[1] || reward.reward_type}</p>
                <small>Weight: {reward.weight} • {reward.requires_approval ? "Teacher approval" : "Automatic"}{reward.coins_awarded ? ` • ${reward.coins_awarded} coins` : ""}</small>
                <div className="mystery-reward-card-actions"><button type="button" onClick={() => startEdit(reward)}>Edit</button><button type="button" onClick={() => toggleActive(reward)}>{reward.is_active ? "Pause" : "Activate"}</button><button type="button" className="danger" onClick={() => deleteReward(reward)}>Delete</button></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mystery-admin-panel">
        <div className="mystery-admin-panel-heading mystery-admin-filter-heading">
          <div><h3>📋 Student spin activity</h3><p>Every spin is recorded with the student's league and the prize they received.</p></div>
          <span className="mystery-admin-record-count">{spins.length} records</span>
        </div>
        {loading ? <p>Loading student activity...</p> : spins.length === 0 ? <p>No students have spun the wheel yet.</p> : (
          <div className="mystery-admin-table-wrap">
            <table className="mystery-admin-table">
              <thead><tr><th>Student</th><th>League at spin</th><th>Spin date</th><th>Reward</th><th>Status</th><th>Teacher note / action</th></tr></thead>
              <tbody>{spins.map((spin) => (
                <tr key={spin.id}>
                  <td>{spin.student?.full_name || `Student #${spin.student_id}`}</td>
                  <td><span className={`mystery-league-tag ${spin.league?.toLowerCase()}`}>{spin.league || "—"}</span></td>
                  <td>{spin.spun_at ? new Date(spin.spun_at).toLocaleString() : "—"}<small className="mystery-week-date">Week of {spin.week_start}</small></td>
                  <td><strong>{spin.reward_name}</strong>{spin.coins_awarded > 0 && <small>+{spin.coins_awarded} coins</small>}</td>
                  <td><span className={`mystery-status-tag ${spin.approval_status || "pending"}`}>{(spin.approval_status || "pending").replaceAll("_", " ")}</span></td>
                  <td className="mystery-admin-action-cell">
                    <input value={statusNotes[spin.id] ?? spin.teacher_note ?? ""} onChange={(e) => setStatusNotes((old) => ({ ...old, [spin.id]: e.target.value }))} placeholder="Optional note" aria-label={`Teacher note for ${spin.student?.full_name || "student"}`} />
                    <select value={spin.approval_status || "pending"} onChange={(e) => updateSpinStatus(spin, e.target.value)} aria-label={`Update reward status for ${spin.student?.full_name || "student"}`}>{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
