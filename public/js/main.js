document.addEventListener('DOMContentLoaded', async () => {
  const subjectsDiv = document.getElementById('subjects-list');
  try {
    const res = await fetch('/api/public/subjects');
    const subjects = await res.json();
    subjectsDiv.innerHTML = subjects.map(s => 
      `<div class="card" data-subject-id="${s._id}">
        <h3>${s.name}</h3>
        <p>${s.description || ''}</p>
        <button class="view-content" data-id="${s._id}">বিস্তারিত দেখুন</button>
      </div>`
    ).join('');

    document.querySelectorAll('.view-content').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const subjectId = e.target.dataset.id;
        document.getElementById('subjects-section').style.display = 'none';
        document.getElementById('notes-section').style.display = 'block';
        document.getElementById('quizzes-section').style.display = 'block';

        const notesRes = await fetch(`/api/public/notes?subject=${subjectId}`);
        const notes = await notesRes.json();
        document.getElementById('notes-list').innerHTML = notes.map(n => 
          `<div class="card"><a href="${n.pdf_url}" target="_blank">${n.title}</a></div>`
        ).join('') || '<p>কোনো পাবলিক নোট নেই</p>';

        const quizRes = await fetch(`/api/public/quizzes?subject=${subjectId}`);
        const quizzes = await quizRes.json();
        document.getElementById('quizzes-list').innerHTML = quizzes.map(q => 
          `<div class="card">${q.title} (সময়: ${q.timeLimit} মিনিট) - <a href="/login.html">লগইন করে অংশগ্রহণ করুন</a></div>`
        ).join('') || '<p>কোনো পাবলিক কুইজ নেই</p>';
      });
    });
  } catch (err) {
    subjectsDiv.innerHTML = '<p>কিছু লোড করতে সমস্যা হয়েছে</p>';
  }
});
