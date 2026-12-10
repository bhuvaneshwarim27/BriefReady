// BriefReady rule engine. Every quote is a slice of the pasted text; nothing is generated.
(function (root) {
  const VAGUE = ['modern', 'simple', 'asap', 'quickly', 'quick', 'soon', 'urgent', 'nice', 'good', 'clean', 'professional', 'attractive', 'user[- ]friendly', 'fast', 'some', 'few', 'several', 'etc', 'and so on', 'basic', 'beautiful', 'cool', 'affordable', 'cheap', 'later', 'next week', 'next month', 'something like', 'maybe', 'might', 'if possible', 'probably', 'not sure', 'or so', 'around', 'approximately'];
  const VAGUE_RE = new RegExp('\\b(' + VAGUE.join('|') + ')\\b', 'gi');
  const NEG_RE = /\b(no|not|don'?t|do not|without|won'?t|exclude|excluding|never)\b/i;

  const CATEGORIES = {
    Deliverables: /\b(website|web ?site|web ?app|app|landing page|pages?|dashboard|logo|design|portal|store|shop|blog|report|poster|video)\b/i,
    Features: /\b(log ?in|sign ?up|register|payments?|pay online|upi|cart|checkout|search|filters?|contact form|form|gallery|booking|book|chat|whatsapp|admin|notifications?|map|reviews?|upload|download)\b/i,
    Constraints: /(₹|\$|\brs\.?\s?\d|\binr\b|\b(budget|must|only|should not|cannot|mobile|responsive|android|ios|wordpress|react|language|kannada|hindi|english|colou?rs?)\b)/i,
    Dates: /\b(deadline|by (mon|tues|wednes|thurs|fri|satur|sun)day|today|tonight|tomorrow|asap|soon|quickly|urgent|next (week|month)|in \d+ (days?|weeks?|months?)|within \d+ (days?|weeks?|months?)|\d{1,2}(st|nd|rd|th)? (of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}|\d{1,2}[\/-]\d{1,2}([\/-]\d{2,4})?)\b/i,
    Responsibilities: /\b((i|we|client|you|our team|my team)('ll| will| can| shall| should| must| need to| to) ?(\w+ )?(provide|send|share|give|write|supply|handle|manage|upload|approve|host))\b/i
  };

  // Decisions every request should settle, in priority order.
  const DECISIONS = [
    ['Scope: pages or deliverables', /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ](\w+ )?pages?\b|\bpages?\s*(:|are|include)|\b(home|about|contact) page\b|\blanding page\b/i, /\b(website|web ?app|app|pages?)\b/i, 'Which pages or screens must be delivered?'],
    ['Features', CATEGORIES.Features, null, 'What must users be able to do on it?'],
    ['Deadline', /\b(deadline|by (mon|tues|wednes|thurs|fri|satur|sun)day|(in|within) \d+ (days?|weeks?|months?)|\d{1,2}(st|nd|rd|th)? (of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}|\d{1,2}\/\d{1,2})\b/i, CATEGORIES.Dates, 'What exact date do you need it by?'],
    ['Content and images', /\b(content|text|images?|photos?|logo)\b/i, null, 'Who will provide the text, images and logo, and by when?'],
    ['Budget', /(₹|\$|\brs\.?\s?)\s?\d|\b\d+\s?(inr|rupees)\b/i, /\b(budget|cheap|affordable|cost|price)\b/i, 'What is the budget?'],
    ['Definition of done', /\b(definition of done|done when|complete when|acceptance|sign[- ]?off)\b/i, null, 'How will we both agree the work is finished?'],
    ['Hosting and domain', /\b(host(ing)?|domain|server|deploy)\b/i, null, 'Who arranges hosting and the domain?'],
    ['Approvals', /\b(approv\w+|sign[- ]?off|review(ed)? by)\b/i, null, 'Who gives final approval?']
  ];

  function clauses(text) {
    const out = [];
    // A full stop ends a clause only before a space, so "Rs. 5.5" style decimals survive.
    const re = /(?:(?!\s+but\b)(?:\b(?:rs|e\.g|i\.e)\.|\.(?!\s|$)|[^.!?;\n]))+/gi;
    let m;
    while ((m = re.exec(text))) {
      const lead = m[0].match(/^[\s,\-•*]*(but\s+)?/i)[0].length;
      const body = m[0].slice(lead).replace(/[\s,]+$/, '');
      if (body.length < 3 || /^(hi|hello|hey|thanks|thank you|regards|dear \w+)[\s\w]{0,12}$/i.test(body)) continue;
      out.push({ text: body, start: m.index + lead, end: m.index + lead + body.length });
    }
    return out;
  }

  function analyze(text) {
    const points = clauses(text).map(c => {
      const vague = [...new Set((c.text.match(VAGUE_RE) || []).map(v => v.toLowerCase()))];
      const categories = Object.keys(CATEGORIES).filter(k => CATEGORIES[k].test(c.text));
      const excluded = NEG_RE.test(c.text);
      // Uncategorised wording is never promoted to Confirmed.
      const status = vague.length || !categories.length ? 'Unclear' : 'Confirmed';
      return { ...c, categories, vague, excluded, status };
    });

    const missing = [], questions = [];
    for (const [name, clear, hint, question] of DECISIONS) {
      if (points.some(p => p.status === 'Confirmed' && clear.test(p.text))) continue;
      const mention = points.find(p => clear.test(p.text) || (hint && hint.test(p.text)));
      if (!mention) missing.push(name);
      questions.push({ name, decision: true, text: mention ? `You wrote "${mention.text}". ${question}` : question });
    }
    for (const p of points) {
      for (const v of p.vague) questions.push({ name: v, text: `What do you mean by "${v}" in "${p.text}"?` });
      if (!p.vague.length && !p.categories.length) questions.push({ name: 'Unrecognised', text: `Is "${p.text}" a requirement? Please explain.` });
    }

    const conflicts = [];
    const pageCounts = points.map(p => [p, p.text.match(/\b(\d+)[- ](\w+ )?pages?\b/i)]).filter(x => x[1]);
    if (new Set(pageCounts.map(x => x[1][1])).size > 1)
      conflicts.push(`Different page counts: ${pageCounts.map(x => `"${x[0].text}"`).join(' and ')}`);
    const re = new RegExp(CATEGORIES.Features.source, 'gi');
    const seen = {};
    for (const p of points) for (const f of p.text.match(re) || []) {
      const key = f.toLowerCase().replace(/[ s]/g, '');
      if (seen[key] && seen[key].excluded !== p.excluded)
        conflicts.push(`"${seen[key].text}" conflicts with "${p.text}"`);
      seen[key] = seen[key] || p;
    }
    for (const [label, find] of [['budgets', /(?:₹|\$|\brs\.?)\s?(\d[\d,]*)/i], ['deadlines', /\b(\d{1,2}(?:st|nd|rd|th)? (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:in|within) \d+ (?:days?|weeks?|months?))\b/i]]) {
      const found = points.map(p => [p, p.text.match(find)]).filter(x => x[1]);
      if (new Set(found.map(x => x[1][1].toLowerCase().replace(/,/g, ''))).size > 1)
        conflicts.push(`Different ${label}: ${found.map(x => `"${x[0].text}"`).join(' and ')}`);
    }
    conflicts.slice().reverse().forEach(c => questions.unshift({ name: 'Conflict', text: `Please resolve: ${c}` }));
    return { points, missing, conflicts, questions, total: DECISIONS.length };
  }

  // Share of the standard decisions that the request or a recorded client answer settles.
  function readiness(result, answers = {}) {
    const open = result.questions.filter(q => q.decision && !(answers[q.text] || '').trim()).length;
    return Math.round(100 * (result.total - open) / result.total);
  }

  function brief(result, answers = {}) {
    const answered = result.questions.filter(q => (answers[q.text] || '').trim());
    const unresolved = result.questions.filter(q => !answered.includes(q));
    const ok = result.points.filter(p => p.status === 'Confirmed');
    const list = items => items.length ? items.map(p => '- ' + p.text).join('\n') : '- To be confirmed';
    const sections = ['Deliverables', 'Features', 'Constraints', 'Dates', 'Responsibilities']
      .map(k => `${k}\n${list(ok.filter(p => !p.excluded && p.categories.includes(k)))}`);
    sections.push('Exclusions and negative statements\n' + list(ok.filter(p => p.excluded)));
    if (answered.length) sections.push('Client answers\n' + answered.map(q => `- ${q.name}: ${answers[q.text].trim()}`).join('\n'));
    sections.push('Open decisions\n' + (unresolved.length ? unresolved.map(q => `- ${q.name}: To be confirmed`).join('\n') : '- None detected'));
    return 'PROJECT BRIEF (draft)\n\n' + sections.join('\n\n');
  }

  const api = { analyze, brief, readiness };
  if (typeof module !== 'undefined') module.exports = api; else root.BriefReady = api;
})(this);
