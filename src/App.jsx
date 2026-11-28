import { useState } from "react";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");

  const menuItems = [
    { icon: "🏡", name: "Dashboard" },
    { icon: "📚", name: "My Subjects" },
    { icon: "🗓️", name: "Timetable" },
    { icon: "📝", name: "Homework" },
    { icon: "🏆", name: "Achievements" },
    { icon: "🎮", name: "Fun Zone" },
    { icon: "💌", name: "Messages" },
  ];

  const subjects = [
    { icon: "🔢", name: "Mathematics", detail: "Numbers, patterns & puzzles", progress: 78, color: "lavender" },
    { icon: "🔬", name: "Science", detail: "Discover how the world works", progress: 64, color: "mint" },
    { icon: "📖", name: "English", detail: "Read, write & express", progress: 86, color: "peach" },
    { icon: "🌍", name: "Social Science", detail: "People, places & history", progress: 52, color: "yellow" },
  ];

  const tasks = [
    { icon: "📐", title: "Revise triangles", subject: "Mathematics", due: "Today", status: "Due soon" },
    { icon: "🧪", title: "Learn the periodic table", subject: "Science", due: "Tomorrow", status: "In progress" },
    { icon: "✍️", title: "English reading practice", subject: "English", due: "Friday", status: "Not started" },
  ];

  const pageDescriptions = {
    "My Subjects": "Explore your subjects and keep track of your learning progress.",
    Timetable: "A little plan can make every learning day brighter.",
    Homework: "Your tasks, practice and learning goals in one place.",
    Achievements: "Celebrate every little milestone along the way.",
    "Fun Zone": "Take a learning break with something fun.",
    Messages: "Updates and notes from your learning team.",
    Settings: "Your account and learning preferences.",
  };

  const renderDashboard = () => (
    <>
      <section className="hero-card">
        <div className="hero-text">
          <span className="tiny-tag">✦ YOUR LEARNING JOURNEY ✦</span>
          <h2>Small steps,<br /><span>big dreams!</span></h2>
          <p>Every lesson you learn brings you closer to the amazing things you can become.</p>
          <button className="primary-button" onClick={() => setActiveTab("My Subjects")}>Explore my subjects <span>→</span></button>
        </div>
        <div className="hero-illustration">
          <div className="sun-circle">☀️</div>
          <div className="hero-bear">🐻</div>
          <div className="floating-book">📚</div>
          <div className="floating-star">⭐</div>
          <div className="hero-caption">You're doing amazing!</div>
        </div>
      </section>

      <section className="stats-grid">
        <article className="stat-card"><span className="stat-icon pink">📚</span><div><p>My subjects</p><h3>4</h3><small>Keep exploring</small></div></article>
        <article className="stat-card"><span className="stat-icon yellow">✏️</span><div><p>Tasks to do</p><h3>3</h3><small>One step at a time</small></div></article>
        <article className="stat-card"><span className="stat-icon mint">⭐</span><div><p>Learning points</p><h3>240</h3><small>You're shining!</small></div></article>
        <article className="stat-card"><span className="stat-icon lavender">🔥</span><div><p>Learning streak</p><h3>5 days</h3><small>Lovely consistency</small></div></article>
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="section-heading"><div><span className="section-kicker">KEEP LEARNING</span><h2>My subjects</h2></div><button className="text-button" onClick={() => setActiveTab("My Subjects")}>View all →</button></div>
          <div className="subject-list">
            {subjects.slice(0, 3).map(subject => (
              <article className="subject-row" key={subject.name}>
                <div className={`subject-icon ${subject.color}`}>{subject.icon}</div>
                <div className="subject-info"><h3>{subject.name}</h3><p>{subject.detail}</p><div className="progress-track"><span style={{ width: `${subject.progress}%` }} /></div></div>
                <strong className="progress-value">{subject.progress}%</strong>
              </article>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="section-heading"><div><span className="section-kicker">YOUR NEXT STEPS</span><h2>Upcoming tasks</h2></div><button className="text-button" onClick={() => setActiveTab("Homework")}>See all →</button></div>
          <div className="task-list">
            {tasks.map(task => <article className="task-row" key={task.title}><span className="task-icon">{task.icon}</span><div className="task-info"><h3>{task.title}</h3><p>{task.subject} · {task.due}</p></div><span className="task-status">{task.status}</span></article>)}
          </div>
        </div>
      </section>

      <section className="motivation-banner"><div className="banner-art">🌷</div><div><span className="section-kicker">A LITTLE REMINDER</span><h2>Progress, not perfection.</h2><p>Every question you ask and every lesson you try helps you grow.</p></div><span className="banner-sparkle">✨</span></section>
    </>
  );

  const renderContent = () => {
    if (activeTab === "Dashboard") return renderDashboard();

    if (activeTab === "My Subjects") return (
      <section className="panel page-panel">
        <div className="section-heading"><div><span className="section-kicker">YOUR LEARNING SPACE</span><h2>All subjects</h2></div></div>
        <div className="all-subjects-grid">{subjects.map(subject => <article className="subject-card" key={subject.name}><div className={`subject-icon ${subject.color}`}>{subject.icon}</div><h3>{subject.name}</h3><p>{subject.detail}</p><div className="progress-track"><span style={{ width: `${subject.progress}%` }} /></div><small>{subject.progress}% completed</small><button className="soft-button" onClick={() => alert(`${subject.name} lessons will appear here.`)}>Open subject →</button></article>)}</div>
      </section>
    );

    if (activeTab === "Timetable") return (
      <section className="panel page-panel"><div className="section-heading"><div><span className="section-kicker">PLAN YOUR WEEK</span><h2>This week's timetable</h2></div></div>
        <div className="schedule-list">{[["Monday","Mathematics","5:00 PM"],["Tuesday","Science","5:00 PM"],["Wednesday","English","5:30 PM"],["Thursday","Mathematics","5:00 PM"],["Saturday","Weekly revision","10:00 AM"]].map(([day, subject, time]) => <article className="schedule-row" key={day}><strong>{day}</strong><span>{subject}</span><span className="schedule-time">🕒 {time}</span></article>)}</div>
        <p className="helper-note">Your teacher will share any timetable changes through Messages.</p>
      </section>
    );

    if (activeTab === "Homework") return (
      <section className="panel page-panel"><div className="section-heading"><div><span className="section-kicker">PRACTISE A LITTLE EVERY DAY</span><h2>Homework & tasks</h2></div></div>
        <div className="task-list expanded">{tasks.map(task => <article className="task-row" key={task.title}><span className="task-icon">{task.icon}</span><div className="task-info"><h3>{task.title}</h3><p>{task.subject} · Due {task.due}</p></div><span className="task-status">{task.status}</span></article>)}</div>
        <p className="helper-note">New homework and test instructions from your teacher will appear here.</p>
      </section>
    );

    if (activeTab === "Achievements") return (
      <section className="panel page-panel"><div className="section-heading"><div><span className="section-kicker">LOOK HOW FAR YOU'VE COME</span><h2>Your achievements</h2></div></div>
        <div className="achievement-grid">{[["🌟","Bright Beginner","You started your learning journey."],["🔥","Five-day Streak","You showed up five days in a row."],["📚","Curious Reader","You explored different subjects."],["💪","Never Give Up","You kept practising."]].map(([icon,title,desc]) => <article className="achievement-card" key={title}><span>{icon}</span><h3>{title}</h3><p>{desc}</p></article>)}</div>
      </section>
    );

    if (activeTab === "Fun Zone") return (
      <section className="panel page-panel"><div className="section-heading"><div><span className="section-kicker">LEARN THROUGH PLAY</span><h2>Fun zone</h2></div></div>
        <div className="fun-grid">{[["🧠","Quick quiz","Test what you know"],["🔤","Word challenge","Play with words"],["🧩","Number puzzle","Try a brain teaser"]].map(([icon,title,desc]) => <button className="fun-card" key={title} onClick={() => alert(`${title} is coming soon!`)}><span>{icon}</span><strong>{title}</strong><small>{desc}</small></button>)}</div>
      </section>
    );

    if (activeTab === "Messages") return (
      <section className="panel page-panel"><div className="section-heading"><div><span className="section-kicker">STAY IN THE LOOP</span><h2>Announcements & messages</h2></div></div>
        <article className="announcement-card"><span>📢</span><div><h3>Welcome to Learñova!</h3><p>Keep an eye on this space for class updates, test announcements and messages from your teacher.</p><small>Learning team · Welcome note</small></div></article>
        <article className="announcement-card"><span>💌</span><div><h3>Keep your learning materials ready</h3><p>Check your homework and revise the notes shared in class.</p><small>Learning reminder</small></div></article>
      </section>
    );

    return (
      <section className="panel page-panel"><div className="section-heading"><div><span className="section-kicker">YOUR ACCOUNT</span><h2>Settings</h2></div></div>
        <div className="settings-card"><div className="settings-avatar">🐻</div><div><h3>Little Learner</h3><p>Student account</p><small>For profile updates, please contact your Learñova teacher.</small></div></div>
        <button className="soft-button" onClick={() => setActiveTab("Dashboard")}>Back to dashboard</button>
      </section>
    );
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon">🌷</div><div><h2>Learñova</h2><p>Learn • Grow • Shine</p></div></div>
        <div className="profile"><div className="avatar">🐻</div><div><h3>Little Learner</h3><p>Student account ✨</p></div></div>
        <p className="menu-heading">YOUR LEARNING SPACE</p>
        <nav>{menuItems.map(item => <button key={item.name} className={`menu-item ${activeTab === item.name ? "active" : ""}`} onClick={() => setActiveTab(item.name)}><span>{item.icon}</span>{item.name}{item.name === "Messages" && <span className="message-dot">2</span>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="plant">🌱</div><h3>Keep growing!</h3><p>Every little step counts.</p><div className="growth-bar"><div /></div><small>You're doing great! 💗</small></div>
        <button className={`settings-button ${activeTab === "Settings" ? "active" : ""}`} onClick={() => setActiveTab("Settings")}>⚙️ Settings</button>
      </aside>
      <main className="main-content">
        <header className="topbar"><div><p className="date-label">YOUR LITTLE CORNER OF THE INTERNET 🌸</p><h1>{activeTab === "Dashboard" ? "Hello, sunshine! ☀️" : activeTab}</h1><p className="welcome-text">{activeTab === "Dashboard" ? "Ready to learn something wonderful today?" : pageDescriptions[activeTab]}</p></div><div className="topbar-right"><button className="notification" onClick={() => setActiveTab("Messages")} aria-label="Notifications">🔔<span /></button><div className="top-avatar">🐻</div></div></header>
        {renderContent()}
        <footer className="app-footer">Made with care at <strong>Learñova</strong> 🌷</footer>
      </main>
    </div>
  );
}

export default App;
