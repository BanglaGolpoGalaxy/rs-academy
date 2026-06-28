document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  if (!token || !user || user.role !== 'student') {
    window.location.href = '/login.html';
    return;
  }

  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = '/login.html';
  });

  const headers = { 'Authorization': `Bearer ${token}` };

  // Load subjects
  const subjectsRes = await fetch('/api/student/subjects', { headers });
  const subjects = await subjectsRes.json();
  const subjectsDiv = document.getElementById('subjects-list');
  subjectsDiv.innerHTML = subjects.map(s => `<div class="card" data-id="${s._id}"><h3>${s.name}</h3><p>${s.description || ''}</p><button class="view-subject" data-id="${s._id}">দেখুন</button></div>`).join('');

  document.querySelectorAll('.view-subject').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const subjectId = e.target.dataset.id;
      document.getElementById('subjects-list').style.display = 'none';
      document.getElementById('content-area').style.display = 'block';
      document.getElementById('subject-title').textContent = subjects.find(s => s._id === subjectId)?.name;

      // Load notes
      const notesRes = await fetch(`/api/student/notes?subject=${subjectId}`, { headers });
      const notes = await notesRes.json();
      document.getElementById('tab-notes').innerHTML = notes.map(n => `<div class="card"><a href="${n.pdf_url}" target="_blank">${n.title}</a></div>`).join('') || 'কোনো নোট নেই';

      // Load quizzes
      const quizzesRes = await fetch(`/api/student/quizzes?subject=${subjectId}`, { headers });
      const quizzes = await quizzesRes.json();
      document.getElementById('tab-quizzes').innerHTML = quizzes.map(q => 
        `<div class="card"><strong>${q.title}</strong> (${q.timeLimit} মিনিট) <button class="take-quiz" data-id="${q._id}">শুরু করুন</button></div>`
      ).join('') || 'কোনো কুইজ নেই';

      document.querySelectorAll('.take-quiz').forEach(btn => {
        btn.addEventListener('click', startQuiz);
      });

      // Back button
      document.getElementById('backBtn').onclick = () => {
        document.getElementById('subjects-list').style.display = 'block';
        document.getElementById('content-area').style.display = 'none';
      };
    });
  });

  // Tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
      document.getElementById(`tab-${tab.dataset.tab}`).style.display = 'block';
      if (tab.dataset.tab === 'attempts') loadAttempts();
    });
  });

  async function startQuiz(e) {
    const quizId = e.target.dataset.id;
    const res = await fetch(`/api/student/quiz/${quizId}/questions`, { headers });
    const { quiz, questions } = await res.json();

    let timeLeft = quiz.timeLimit * 60;
    const quizHTML = `
      <div class="quiz-container">
        <h3>${quiz.title}</h3>
        <div id="timer">সময়: ${formatTime(timeLeft)}</div>
        <form id="quizForm">
          ${questions.map((q, idx) => `
            <div class="card">
              <p><strong>${idx+1}. ${q.question}</strong></p>
              <label><input type="radio" name="q${q._id}" value="a"> ${q.option_a}</label><br>
              <label><input type="radio" name="q${q._id}" value="b"> ${q.option_b}</label><br>
              <label><input type="radio" name="q${q._id}" value="c"> ${q.option_c}</label><br>
              <label><input type="radio" name="q${q._id}" value="d"> ${q.option_d}</label>
            </div>
          `).join('')}
          <button type="submit">জমা দিন</button>
        </form>
      </div>
    `;
    document.getElementById('tab-quizzes').innerHTML = quizHTML;

    const timerInterval = setInterval(() => {
      timeLeft--;
      document.getElementById('timer').textContent = `সময়: ${formatTime(timeLeft)}`;
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        document.getElementById('quizForm').requestSubmit();
      }
    }, 1000);

    document.getElementById('quizForm').addEventListener('submit', async (e2) => {
      e2.preventDefault();
      clearInterval(timerInterval);
      const answers = questions.map(q => {
        const selected = document.querySelector(`input[name="q${q._id}"]:checked`);
        return { questionId: q._id, selectedOption: selected ? selected.value : null };
      });
      const submitRes = await fetch(`/api/student/quiz/${quizId}/submit`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      });
      const result = await submitRes.json();
      alert(`আপনার স্কোর: ${result.score}/${result.total}`);
      loadAttempts();
    });
  }

  function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  }

  async function loadAttempts() {
    const res = await fetch('/api/student/attempts', { headers });
    const attempts = await res.json();
    document.getElementById('tab-attempts').innerHTML = attempts.map(a => 
      `<div class="card">${a.quiz?.title || 'কুইজ'} - স্কোর: ${a.score}/${a.total} (${new Date(a.attemptedAt).toLocaleString()})</div>`
    ).join('') || 'কোনো ফলাফল নেই';
  }
});
