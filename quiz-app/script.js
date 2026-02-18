// ===========================
// STATE VARIABLES
// ===========================
let questions = [];      // Array of quiz questions from AI
let currentQ = 0;        // Index of current question
let score = 0;           // User's current score
let currentTopic = '';   // Topic the user entered
let answered = false;    // Has the current question been answered?


// ===========================
// 🔑 YOUR OPENROUTER API KEY
// ===========================
const OPENROUTER_API_KEY = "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";


// ===========================
// UTILITY FUNCTIONS
// ===========================

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function setTopic(t) {
  document.getElementById('topicInput').value = t;
}

function showError(msg) {
  const box = document.getElementById('errorBox');
  box.textContent = msg;
  box.style.display = 'block';
}

function hideError() {
  document.getElementById('errorBox').style.display = 'none';
}


// ===========================
// STEP 1: GENERATE QUIZ (API CALL)
// ===========================
async function generateQuiz() {
  const input = document.getElementById('topicInput').value.trim();

  if (!input) {
    showError('Please enter a topic first!');
    return;
  }

  hideError();
  currentTopic = input;

  document.getElementById('loadingTopic').textContent = `"${input}"`;
  showScreen('screen-loading');

  const prompt = `Generate exactly 5 multiple choice quiz questions about: "${input}"

Return ONLY a valid JSON array. No extra text, no markdown, no explanation.
Format:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answer": 0
  }
]

The "answer" field is the index (0-3) of the correct option in the options array.
Make questions educational and interesting. Vary the difficulty slightly.`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "HTTP-Referer": window.location.href,
        "X-Title": "AI Quiz Generator"
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        max_tokens: 1000,
        messages: [
          { role: "user", content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData?.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices[0].message.content;
    const clean = text.replace(/```json|```/g, '').trim();
    questions = JSON.parse(clean);

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('No questions received from AI');
    }

    startQuiz();

  } catch (err) {
    showScreen('screen-input');
    showError('❌ Could not generate quiz. ' + (err.message || 'Please try again.'));
  }
}


// ===========================
// STEP 2: START QUIZ
// ===========================
function startQuiz() {
  currentQ = 0;
  score = 0;
  showScreen('screen-quiz');
  renderQuestion();
}


// ===========================
// STEP 3: RENDER A QUESTION
// ===========================
function renderQuestion() {
  answered = false;

  const q = questions[currentQ];
  const total = questions.length;

  document.getElementById('progressBar').style.width = `${(currentQ / total) * 100}%`;
  document.getElementById('qCount').textContent = `Question ${currentQ + 1} of ${total}`;
  document.getElementById('qScore').textContent = `Score: ${score}`;
  document.getElementById('questionText').textContent = q.question;
  document.getElementById('nextBtn').style.display = 'none';

  const fb = document.getElementById('feedback');
  fb.className = 'feedback';
  fb.textContent = '';

  const letters = ['A', 'B', 'C', 'D'];
  const container = document.getElementById('optionsContainer');
  container.innerHTML = '';

  q.options.forEach((optionText, index) => {
    const div = document.createElement('div');
    div.className = 'option';
    div.innerHTML = `
      <div class="option-letter">${letters[index]}</div>
      <div>${optionText}</div>
    `;
    div.onclick = () => selectAnswer(index, div);
    container.appendChild(div);
  });
}


// ===========================
// STEP 4: HANDLE ANSWER SELECTION
// ===========================
function selectAnswer(selectedIndex, clickedEl) {
  if (answered) return;
  answered = true;

  const q = questions[currentQ];
  const correctIndex = q.answer;
  const allOptions = document.querySelectorAll('.option');

  allOptions.forEach(opt => opt.classList.add('disabled'));

  const fb = document.getElementById('feedback');

  if (selectedIndex === correctIndex) {
    clickedEl.classList.add('correct');
    clickedEl.querySelector('.option-letter').textContent = '✓';
    score++;
    fb.className = 'feedback correct-fb show';
    fb.textContent = '✅ Correct! Well done!';
  } else {
    clickedEl.classList.add('wrong');
    clickedEl.querySelector('.option-letter').textContent = '✗';
    allOptions[correctIndex].classList.add('correct');
    allOptions[correctIndex].querySelector('.option-letter').textContent = '✓';
    fb.className = 'feedback wrong-fb show';
    fb.textContent = `❌ Incorrect. The correct answer was: "${q.options[correctIndex]}"`;
  }

  document.getElementById('qScore').textContent = `Score: ${score}`;

  const nextBtn = document.getElementById('nextBtn');
  nextBtn.style.display = 'block';
  nextBtn.textContent = currentQ === questions.length - 1 ? 'See Results 🎯' : 'Next →';
}


// ===========================
// STEP 5: GO TO NEXT QUESTION
// ===========================
function nextQuestion() {
  currentQ++;
  if (currentQ >= questions.length) {
    showResults();
  } else {
    renderQuestion();
  }
}


// ===========================
// STEP 6: SHOW RESULTS
// ===========================
function showResults() {
  showScreen('screen-results');

  const total = questions.length;
  const pct = Math.round((score / total) * 100);

  document.getElementById('finalScore').textContent = `${score}/${total}`;
  document.getElementById('correctCount').textContent = score;
  document.getElementById('wrongCount').textContent = total - score;
  document.getElementById('pctCount').textContent = `${pct}%`;

  let title, sub;
  if (pct === 100)      { title = '🏆 Perfect Score!'; sub = 'You absolutely nailed it!'; }
  else if (pct >= 80)   { title = '🎉 Excellent!'; sub = 'You really know this topic!'; }
  else if (pct >= 60)   { title = '👍 Good Job!'; sub = "A bit more practice and you'll master it!"; }
  else if (pct >= 40)   { title = '📚 Keep Going!'; sub = 'Review the topic and try again.'; }
  else                  { title = "💪 Don't Give Up!"; sub = 'Read up on the topic and try again!'; }

  document.getElementById('resultTitle').textContent = title;
  document.getElementById('resultSub').textContent = sub;
}


// ===========================
// EXTRA: RETRY & NEW QUIZ
// ===========================
function retryQuiz() {
  document.getElementById('topicInput').value = currentTopic;
  generateQuiz();
}

function newQuiz() {
  document.getElementById('topicInput').value = '';
  hideError();
  showScreen('screen-input');
}


// ===========================
// KEYBOARD SHORTCUT
// ===========================
document.getElementById('topicInput').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    generateQuiz();
  }
});
