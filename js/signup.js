/* Create an account: the same four steps and fields as the PhysicX app had (Account, Profile, Preferences, Review).
 * The profile is stored as profile.learning, in the app's own shape (PhysicX/src/components/Auth/profile.ts):
 * change both together. A draft without the password is kept in this tab, so a reload loses nothing. */
(function () {
  const ROLES = [
    { id: 'student', title: 'Student', description: 'Learn and prepare for exams' },
    { id: 'teacher', title: 'Teacher', description: 'Teach and demonstrate' },
    { id: 'institute', title: 'Institute', description: 'Set up learning for a team' },
    { id: 'independent', title: 'Independent learner', description: 'Explore at your own pace' }
  ];
  const FIELDS = {
    student: [
      { key: 'educationLevel', label: 'Education level', options: ['Secondary school', 'Higher secondary / sixth form', 'Undergraduate', 'Postgraduate', 'Other'] },
      { key: 'year', label: 'Class, grade or year', placeholder: 'e.g. Grade 11 or Year 2' },
      { key: 'curriculum', label: 'Curriculum / board / course', placeholder: 'e.g. CBSE, IB, A-level or BSc Physics' },
      { key: 'institution', label: 'School / college', optional: true, placeholder: 'Your school or college' },
      { key: 'exam', label: 'Target examination', optional: true, placeholder: 'e.g. JEE, NEET, AP Physics' }
    ],
    teacher: [
      { key: 'institution', label: 'School / institution', placeholder: 'Institution name or Independent tutor' },
      { key: 'teachingLevel', label: 'Primary teaching level', options: ['Middle school', 'Secondary school', 'Higher secondary', 'University', 'Multiple levels'] },
      { key: 'subjects', label: 'Subjects / courses taught', placeholder: 'e.g. Physics, Mechanics' },
      { key: 'curriculum', label: 'Curriculum / board', placeholder: 'e.g. CBSE, IB or university syllabus' },
      { key: 'experience', label: 'Teaching experience', options: ['Less than 1 year', '1–3 years', '4–10 years', 'More than 10 years'] },
      { key: 'classSize', label: 'Typical class size', options: ['1–10 learners', '11–30 learners', '31–60 learners', 'More than 60 learners'] }
    ],
    institute: [
      { key: 'institution', label: 'Institution name', placeholder: 'Official institution name' },
      { key: 'institutionType', label: 'Institution type', options: ['School', 'College / university', 'Coaching / tutoring centre', 'Research organisation', 'Other'] },
      { key: 'position', label: 'Your role at the institution', placeholder: 'e.g. Principal, department head, administrator' },
      { key: 'teamSize', label: 'Expected number of learners', options: ['1–50', '51–200', '201–1,000', 'More than 1,000'] },
      { key: 'curriculum', label: 'Programmes / curricula', placeholder: 'e.g. Secondary science, BSc Physics' },
      { key: 'website', label: 'Institution website', optional: true, type: 'url', placeholder: 'https://example.edu' }
    ],
    independent: [
      { key: 'background', label: 'Learning background', options: ['School-level science', 'University-level science', 'Professional / researcher', 'Returning to learning', 'Just getting started'] },
      { key: 'focus', label: 'What would you like to explore?', placeholder: 'e.g. Space, motion or everyday physics' },
      { key: 'occupation', label: 'Field of work / study', optional: true, placeholder: 'e.g. Engineering, design or astronomy' }
    ]
  };
  const TOPICS = ['Mechanics', 'Waves & sound', 'Electricity & magnetism', 'Optics', 'Thermodynamics', 'Modern physics', 'Astronomy'];
  const GOALS = {
    student: ['Understand concepts', 'Prepare for exams', 'Practise problem solving', 'Complete a project'],
    teacher: ['Demonstrate concepts', 'Plan lessons', 'Create classroom activities', 'Support individual learners'],
    institute: ['Set up virtual labs', 'Support the curriculum', 'Train educators', 'Run collaborative projects'],
    independent: ['Explore a new interest', 'Build practical intuition', 'Refresh my knowledge', 'Support a personal project']
  };
  const LANGUAGES = ['English', 'Hindi', 'Bengali', 'Tamil', 'Telugu', 'Marathi', 'Spanish', 'French', 'Other'];
  const CONFIDENCE = ['Starting with the basics', 'Comfortable with fundamentals', 'Ready for advanced topics', 'Mixed levels'];
  const FORMATS = ['Interactive experiments', 'Guided explanations', 'Graphs and visual models', 'Practice problems', 'A mix of everything'];
  const FREQUENCY = ['A few times a month', '1–2 sessions per week', '3–5 sessions per week', 'Daily'];
  const TITLES = [
    ['Create your account', 'Start with your role and account details. 7 days free, no card needed.'],
    ['A little about you', 'Help us choose the right level and context.'],
    ['Make PhysicX your own', 'Tell us what, why and how you want to learn.'],
    ['Review your profile', 'Check your details before creating your account.']
  ];
  const DRAFT = 'physicx.profile-draft.v1';

  const empty = () => ({ version: 1, name: '', email: '', role: 'student', country: '', language: 'English', details: {}, topics: [], goal: '', confidence: '', format: '', frequency: '' });
  function forStorage(p) {
    return {
      version: 1, name: p.name.trim(), email: p.email.trim(), role: p.role, country: p.country.trim(), language: p.language,
      details: Object.fromEntries(FIELDS[p.role].map((f) => [f.key, String(p.details[f.key] || '').trim()]).filter(([, v]) => v)),
      topics: TOPICS.filter((t) => p.topics.includes(t)), goal: p.goal, confidence: p.confidence, format: p.format, frequency: p.frequency
    };
  }
  function readDraft() {
    try {
      const v = JSON.parse(sessionStorage.getItem(DRAFT) || 'null');
      if (!v || v.version !== 1 || !FIELDS[v.role] || !Array.isArray(v.topics) || typeof v.details !== 'object') return null;
      return { ...empty(), ...forStorage({ ...empty(), ...v }) };
    } catch { return null; }
  }
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === false || value == null) continue;
      if (key === 'text') node.textContent = value; else node.setAttribute(key, value === true ? '' : value);
    }
    children.forEach((child) => node.append(child));
    return node;
  };
  const fill = (select, values, value) => {
    select.replaceChildren(el('option', { value: '', text: 'Choose an option' }), ...values.map((v) => el('option', { value: v, text: v })));
    select.value = value || '';
  };

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('signup-form');
    if (!form) return;
    const auth = window.APP_AUTH, route = window.AppRoute || ((p) => p);
    const message = document.getElementById('signup-message'), title = document.getElementById('signup-title'), subtitle = document.getElementById('signup-subtitle');
    const back = form.querySelector('[data-back]'), next = form.querySelector('[data-next]'), oauthArea = document.querySelector('[data-oauth-area]');
    let profile = readDraft() || empty(), step = 0, busy = false;
    const save = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify(forStorage(profile))); } catch { /* private mode */ } };

    function renderRoles() {
      const grid = form.querySelector('[data-roles]');
      grid.replaceChildren(...ROLES.map((role) => {
        const input = el('input', { type: 'radio', name: 'role', value: role.id, checked: profile.role === role.id });
        input.addEventListener('change', () => { profile.role = role.id; profile.details = {}; profile.goal = ''; save(); renderRoles(); });
        return el('label', { class: `role-option${profile.role === role.id ? ' is-selected' : ''}` }, input, el('span', {}, el('strong', { text: role.title }), el('small', { text: role.description })));
      }));
      form.querySelector('[data-name-label]').textContent = profile.role === 'institute' ? 'Contact person’s full name' : 'Full name';
    }
    function renderRoleFields() {
      form.querySelector('[data-role-label]').textContent = `${ROLES.find((r) => r.id === profile.role).title} profile`;
      form.querySelector('[data-role-fields]').replaceChildren(...FIELDS[profile.role].map((f) => {
        const id = `signup-${f.key}`;
        const control = f.options ? el('select', { id, name: f.key, required: !f.optional }) : el('input', { id, name: f.key, type: f.type || 'text', maxlength: '180', required: !f.optional, placeholder: f.placeholder || '' });
        if (f.options) fill(control, f.options, profile.details[f.key]); else control.value = profile.details[f.key] || '';
        control.addEventListener(f.options ? 'change' : 'input', () => { profile.details[f.key] = control.value; save(); });
        return el('div', { class: 'field' }, el('label', { for: id }, f.label, ...(f.optional ? [el('small', { class: 'optional', text: 'Optional' })] : [])), control);
      }));
      fill(form.language, LANGUAGES, profile.language);
    }
    function renderPreferences() {
      form.querySelector('[data-topics]').replaceChildren(...TOPICS.map((topic) => {
        const input = el('input', { type: 'checkbox', value: topic, checked: profile.topics.includes(topic) });
        const label = el('label', { class: `topic-option${profile.topics.includes(topic) ? ' is-selected' : ''}` }, input, topic);
        input.addEventListener('change', () => { profile.topics = input.checked ? [...profile.topics, topic] : profile.topics.filter((t) => t !== topic); label.classList.toggle('is-selected', input.checked); save(); });
        return label;
      }));
      fill(form.goal, GOALS[profile.role], profile.goal);
      fill(form.confidence, CONFIDENCE, profile.confidence);
      fill(form.format, FORMATS, profile.format);
      fill(form.frequency, FREQUENCY, profile.frequency);
      form.querySelector('[data-confidence-label]').textContent = profile.role === 'institute' ? 'Typical learner confidence' : 'Confidence with physics';
    }
    function renderReview() {
      const rows = [
        ['Name', profile.name], ['Email', profile.email], ['Role', ROLES.find((r) => r.id === profile.role).title], ['Country / region', profile.country], ['Language', profile.language],
        ...FIELDS[profile.role].filter((f) => profile.details[f.key]).map((f) => [f.label, profile.details[f.key]]),
        ['Interests', profile.topics.join(', ')], ['Goal', profile.goal], ['Confidence', profile.confidence], ['Format', profile.format], ['Usage', profile.frequency]
      ];
      form.querySelector('[data-review]').replaceChildren(...rows.map(([label, value]) => el('div', {}, el('dt', { text: label }), el('dd', { text: value }))));
    }
    function show(to) {
      step = to;
      form.querySelectorAll('[data-step]').forEach((node) => { node.hidden = Number(node.dataset.step) !== step; });
      document.querySelectorAll('[data-step-dot]').forEach((dot) => {
        const index = Number(dot.dataset.stepDot);
        dot.classList.toggle('is-complete', index < step);
        if (index === step) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current');
        dot.querySelector('span').textContent = index < step ? '✓' : String(index + 1);
      });
      [title.textContent, subtitle.textContent] = TITLES[step];
      back.hidden = step === 0;
      next.textContent = step === 3 ? 'Create account' : 'Continue →';
      if (oauthArea) oauthArea.hidden = step !== 0;
      if (step === 0) renderRoles(); if (step === 1) renderRoleFields(); if (step === 2) renderPreferences(); if (step === 3) renderReview();
      title.focus({ preventScroll: true });
      title.scrollIntoView({ block: 'nearest' });
    }

    form.name.value = profile.name; form.email.value = profile.email; form.country.value = profile.country;
    form.name.addEventListener('input', () => { profile.name = form.name.value; save(); });
    form.email.addEventListener('input', () => { profile.email = form.email.value; save(); });
    form.country.addEventListener('input', () => { profile.country = form.country.value; save(); });
    form.language.addEventListener('change', () => { profile.language = form.language.value; save(); });
    ['goal', 'confidence', 'format', 'frequency'].forEach((key) => form[key].addEventListener('change', () => { profile[key] = form[key].value; save(); }));
    back.addEventListener('click', () => { message.className = 'status-message'; message.textContent = ''; show(step - 1); });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      message.className = 'status-message'; message.textContent = '';
      const fail = (text) => auth.setMessage(message, 'error', text);
      if (step === 0) {
        if (!profile.name.trim()) return fail('Enter your full name.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) return fail('Enter a valid email address.');
        if (form.password.value.length < 10) return fail('Use at least 10 characters for your password.');
        if (form.password.value !== form.confirm.value) return fail('The passwords do not match.');
      }
      if (step === 1 && (!profile.country.trim() || !profile.language || FIELDS[profile.role].some((f) => !f.optional && !String(profile.details[f.key] || '').trim()))) return fail('Complete the required profile fields.');
      if (step === 2) {
        if (!profile.topics.length) return fail('Choose at least one physics interest.');
        if (!profile.goal || !profile.confidence || !profile.format || !profile.frequency) return fail('Answer each question, so PhysicX starts at the right level.');
      }
      if (step < 3) return show(step + 1);
      if (busy) return;
      busy = true; next.disabled = back.disabled = true; next.textContent = 'Creating account...';
      const email = profile.email.trim().toLowerCase();
      const result = await auth.apiRequest('/register', { method: 'POST', body: { email, password: form.password.value, display_name: profile.name.trim(), profile: { learning: forStorage(profile) } } });
      busy = false; next.disabled = back.disabled = false; next.textContent = 'Create account';
      if (!result.success) return fail(result.message);
      form.password.value = form.confirm.value = '';
      sessionStorage.removeItem(DRAFT);
      auth.storePendingEmail(email);
      auth.setMessage(message, 'success', 'Account created. Enter the code we emailed you to finish.');
      window.setTimeout(() => { window.location.href = route('verify-otp.html'); }, 900);
    });

    show(0);
  });
})();
