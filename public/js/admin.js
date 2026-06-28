document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  if (!token || !user || user.role !== 'admin') {
    window.location.href = '/login.html';
    return;
  }

  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = '/login.html';
  });

  const headers = { 'Authorization': `Bearer ${token}` };

  // Load subjects
  async function loadSubjects() {
    const res = await fetch('/api/admin/subjects', { headers });
    const subjects = await res.json();
    const list = document.getElementById('subjectsList');
    list.innerHTML = subjects.map(s => `<li>${s.name} - <button onclick="editSubject('${s._id}')">এডিট</button> <button onclick="deleteSubject('${s._id}')">ডিলিট</button></li>`).join('');
    // Populate selects
    [document.getElementById('noteSubject'), document.getElementById('quizSubject')].forEach(select => {
      select.innerHTML = subjects.map(s => `<option value="${s._id}">${s.name}</option>`).join('');
    });
    // Attempt filter
    document.getElementById('attemptQuizFilter').innerHTML = '<option value="">-- কুইজ বাছুন --</option>' +
      (await (await fetch('/api/admin/quizzes', { headers })).json()).map(q => `<option value="${q._id}">${q.title}</option>`).join('');
  }

  // Add subject
  document.getElementById('addSubjectForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('subjectName').value;
    const description = document.getElementById('subjectDesc').value;
    await fetch('/api/admin/subjects', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description })
    });
    loadSubjects();
  });

  window.deleteSubject = async (id) => {
    await fetch(`/api/admin/subjects/${id}`, { method: 'DELETE', headers });
    loadSubjects();
  };

  // Load notes
  async function loadNotes() {
    const res = await fetch('/api/admin/notes', { headers });
    const notes = await res.json();
    document.getElementById('notesList').innerHTML = notes.map(n => 
      `<div class="card">
        <strong>${n.title}</strong> (${n.subject?.name || 'N/A'})
        <label class="toggle">
          <input type="checkbox" ${n.isPublic ? 'checked' : ''} onchange="toggleNotePublic('${n._id}', this.checked)">
          পাবলিক
        </label>
        <button onclick="deleteNote('${n._id}')">ডিলিট</button>
      </div>`
    ).join('');
  }

  document.getElementById('addNoteForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', document.getElementById('noteTitle').value);
    formData.append('subject', document.getElementById('noteSubject').value);
    formData.append('isPublic', document.getElementById('noteIsPublic').checked);
    formData.append('pdf', document.getElementById('notePdf').files[0]);

    await fetch('/api/admin/notes', { method: 'POST', headers: { Authorization: headers.Authorization }, body: formData });
    loadNotes();
  });

  window.toggleNotePublic = async (id, isPublic) => {
    await fetch(`/api/admin/notes/${id}`, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublic })
    });
    loadNotes();
  };

  window.deleteNote = async (id) => {
    await fetch(`/api/admin/notes/${id}`, { method: 'DELETE', headers });
    loadNotes();
  };

  // Load quizzes
  async function loadQuizzes() {
    const res = await fetch('/api/admin/quizzes', { headers });
    const quizzes = await res.json();
    document.getElementById('quizzesList').innerHTML = quizzes.map(q => 
      `<div class="card">
        <strong>${q.title}</strong> (${q.subject?.name})
        <label class="toggle">
          <input type="checkbox" ${q.isPublic ? 'checked' : ''} onchange="toggleQuizPublic('${q._id}', this.checked)">
          পাবলিক
        </label>
        <button onclick="manageQuestions('${q._id}')">প্রশ্ন</button>
        <button onclick="deleteQuiz('${q._id}')">ডিলিট</button>
      </div>`
    ).join('');
    // Update attempt filter too
    document.getElementById('attemptQuizFilter').innerHTML = '<option value="">-- কুইজ বাছুন --</option>' +
      quizzes.map(q => `<option value="${q._id}">${q.title}</option>`).join('');
  }

  document.getElementById('addQuizForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      title: document.getElementById('quizTitle').value,
      subject: document.getElementById('quizSubject').value,
      timeLimit: parseInt(document.getElementById('quizTime').value),
      isPublic: document.getElementById('quizIsPublic').checked
    };
    await fetch('/api/admin/quizzes', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    loadQuizzes();
  });

  window.toggleQuizPublic = async (id, isPublic) => {
    await fetch(`/api/admin/quizzes/${id}`, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublic })
    });
    loadQuizzes();
  };

  window.deleteQuiz = async (id) => {
    await fetch(`/api/admin/quizzes/${id}`, { method: 'DELETE', headers });
    loadQuizzes();
  };

  window.manageQuestions = async (quizId) => {
    const res = await fetch(`/api/admin/quizzes/${quizId}/questions`, { headers });
    const questions = await res.json();
    const questionForm = `
      <h4>প্রশ্ন যোগ করুন</h4>
      <form id="addQuestionForm">
        <input type="text" id="qText" placeholder="প্রশ্ন" required>
        <input type="text" id="optA" placeholder="অপশন A" required>
        <input type="text" id="optB" placeholder="অপশন B" required>
        <input type="text" id="optC" placeholder="অপশন C" required>
        <input type="text" id="optD" placeholder="অপশন D" required>
        <select id="correctOption" required>
          <option value="">সঠিক উত্তর</option>
          <option value="a">A</option>
          <option value="b">B</option>
          <option value="c">C</option>
          <option value="d">D</option>
        </select>
        <button type="submit">যোগ করুন</button>
      </form>
      <h4>বিদ্যমান প্রশ্ন</h4>
      <div id="questionsList">${questions.map(q => `<p>${q.question} - <button onclick="deleteQuestion('${q._id}')">ডিলিট</button></p>`).join('')}</div>
    `;
    document.getElementById('quizzesList').insertAdjacentHTML('beforebegin', questionForm);

    document.getElementById('addQuestionForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const newQ = {
        question: document.getElementById('qText').value,
        option_a: document.getElementById('optA').value,
        option_b: document.getElementById('optB').value,
        option_c: document.getElementById('optC').value,
        option_d: document.getElementById('optD').value,
        correct_option: document.getElementById('correctOption').value
      };
      await fetch(`/api/admin/quizzes/${quizId}/questions`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(newQ)
      });
      manageQuestions(quizId); // refresh
    });

    window.deleteQuestion = async (qId) => {
      await fetch(`/api/admin/questions/${qId}`, { method: 'DELETE', headers });
      manageQuestions(quizId);
    };
  };

  // Attempts
  document.getElementById('attemptQuizFilter').addEventListener('change', async (e) => {
    const quizId = e.target.value;
    const url = quizId ? `/api/admin/attempts?quiz=${quizId}` : '/api/admin/attempts';
    const res = await fetch(url, { headers });
    const attempts = await res.json();
    document.getElementById('attemptsList').innerHTML = attempts.map(a => 
      `<div class="card">${a.student?.name} - ${a.quiz?.title}: ${a.score}/${a.total} (${new Date(a.attemptedAt).toLocaleString()})</div>`
    ).join('');
  });

  // Init
  loadSubjects();
  loadNotes();
  loadQuizzes();
});
