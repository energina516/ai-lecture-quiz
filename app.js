(() => {
  'use strict';

  const questions = Array.isArray(window.QUIZ_QUESTIONS) ? window.QUIZ_QUESTIONS : [];
  const app = document.querySelector('#app');
  const STORAGE_KEY = 'ai-lecture-quiz-v1';
  let state = { started: false, index: 0, answers: [], selected: null, revealed: false };

  const escapeHtml = (value) => String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.started && Number.isInteger(saved.index) && Array.isArray(saved.answers)) {
        state = { ...state, ...saved, selected: null, revealed: false };
      }
    } catch (_) {}
  }

  function start(reset = false) {
    if (reset) localStorage.removeItem(STORAGE_KEY);
    state = { started: true, index: 0, answers: [], selected: null, revealed: false };
    save();
    renderQuestion();
  }

  function renderStart() {
    app.innerHTML = `
      <section class="screen hero">
        <h2>내가 강의를<br>얼마나 이해했을까?</h2>
        <p class="hero-copy">핵심 개념부터 응용까지, 한 문제씩 풀며 이해도를 확인해 보세요. 선택 즉시 정답 여부와 해설을 확인할 수 있어요.</p>
        <div class="meta-row">
          <span class="pill">20문항</span><span class="pill">약 5분</span><span class="pill">초급 → 고급</span>
        </div>
        <div class="notice"><strong>개인정보를 받지 않아요.</strong>답변과 점수는 현재 휴대폰 브라우저에만 저장되며 다른 사람에게 공개되지 않습니다.</div>
        <button class="primary" id="start-button" type="button">퀴즈 시작하기</button>
      </section>`;
    document.querySelector('#start-button').addEventListener('click', () => start(true));
  }

  function levelFor(index) {
    if (index < 7) return '기초';
    if (index < 14) return '중급';
    return '심화';
  }

  function renderQuestion() {
    if (state.index >= questions.length) return renderResult();
    const q = questions[state.index];
    const progress = Math.round((state.index / questions.length) * 100);
    app.innerHTML = `
      <section class="screen quiz-screen">
        <div class="progress-head"><span>진행률</span><b>${state.index + 1} / ${questions.length}</b></div>
        <div class="progress-track" aria-label="진행률 ${progress}%"><div class="progress-fill" style="width:${progress}%"></div></div>
        <article class="question-card">
          <span class="level">${levelFor(state.index)} 문제</span>
          <h2>${escapeHtml(q.question)}</h2>
          <div class="options" role="group" aria-label="답안 선택">
            ${q.choices.map((choice, i) => `
              <button class="option" type="button" data-choice="${i + 1}">
                <span class="option-number">${i + 1}</span><span class="option-text">${escapeHtml(choice)}</span>
              </button>`).join('')}
          </div>
          <div id="feedback-slot"></div>
        </article>
      </section>`;
    document.querySelectorAll('.option').forEach(button => button.addEventListener('click', choose));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function choose(event) {
    if (state.revealed) return;
    const selected = Number(event.currentTarget.dataset.choice);
    const q = questions[state.index];
    const correct = selected === q.answer;
    state.selected = selected;
    state.revealed = true;
    state.answers.push({ selected, correct, answer: q.answer });
    save();

    document.querySelectorAll('.option').forEach(button => {
      const choice = Number(button.dataset.choice);
      button.disabled = true;
      if (choice === selected) button.classList.add('selected', correct ? 'correct' : 'wrong');
      if (!correct && choice === q.answer) button.classList.add('correct-answer');
    });

    const answerText = q.choices[q.answer - 1];
    document.querySelector('#feedback-slot').innerHTML = `
      <div class="feedback ${correct ? 'correct' : 'wrong'}" role="status">
        <p class="feedback-title">${correct ? '정답이에요! 🎉' : '아쉬워요, 오답이에요.'}</p>
        ${correct ? '' : `<p class="answer-line">정답: ${q.answer}번 · ${escapeHtml(answerText)}</p>`}
        <p>${escapeHtml(q.explanation)}</p>
      </div>
      <button class="primary" id="next-button" type="button">${state.index + 1 === questions.length ? '결과 확인하기' : '다음 문제'}</button>`;
    document.querySelector('#next-button').addEventListener('click', next);
    document.querySelector('#next-button').focus({ preventScroll: true });
  }

  function next() {
    state.index += 1;
    state.selected = null;
    state.revealed = false;
    save();
    renderQuestion();
  }

  function renderResult() {
    const correct = state.answers.filter(item => item.correct).length;
    const score = Math.round((correct / questions.length) * 100);
    const wrongNumbers = state.answers.map((item, i) => item.correct ? null : i + 1).filter(Boolean);
    const message = score >= 90 ? '핵심을 아주 탄탄하게 이해했어요.' : score >= 70 ? '좋아요! 틀린 부분만 복습하면 충분해요.' : score >= 50 ? '기초는 잡혔어요. 해설을 중심으로 다시 확인해 보세요.' : '강의를 한 번 더 살펴보고 다시 도전해 보세요.';
    localStorage.removeItem(STORAGE_KEY);
    app.innerHTML = `
      <section class="screen result">
        <h2>퀴즈를 모두<br>완료했어요!</h2>
        <p class="result-copy">${message}</p>
        <div class="score-card"><div class="score-number">${score}<span>점</span></div><div class="score-label">20문항 기준</div></div>
        <div class="result-grid">
          <div class="result-stat"><b>${correct}</b><span>정답</span></div>
          <div class="result-stat"><b>${questions.length - correct}</b><span>오답</span></div>
        </div>
        <h3 class="review-title">문항별 결과</h3>
        <div class="review-list">${state.answers.map((item, i) => `<div class="review-item ${item.correct ? '' : 'wrong'}"><span>${i + 1}번</span><span>${item.correct ? '정답 ✓' : `오답 · 정답 ${item.answer}번`}</span></div>`).join('')}</div>
        ${wrongNumbers.length ? `<div class="notice" style="margin-top:18px"><strong>복습 추천</strong>${wrongNumbers.join(', ')}번 문제의 해설을 다시 확인해 보세요.</div>` : ''}
        <button class="primary" id="retry-button" type="button">처음부터 다시 풀기</button>
      </section>`;
    document.querySelector('#retry-button').addEventListener('click', () => start(true));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (questions.length !== 20) {
    app.innerHTML = '<div class="notice"><strong>문항을 불러오지 못했습니다.</strong>잠시 후 다시 접속해 주세요.</div>';
    return;
  }
  load();
  state.started ? renderQuestion() : renderStart();
})();
