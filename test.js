// Run: node test.js
const assert = require('assert');
const { analyze, brief } = require('./engine.js');

const text = 'We need a modern website quickly. It should have 5 pages and a contact form. Budget is Rs. 15,000. No online payment, but maybe payment later.';
const r = analyze(text);

r.points.forEach(p => assert.strictEqual(text.slice(p.start, p.end), p.text, 'quote must match source'));
assert(r.points.some(p => p.status === 'Unclear' && p.vague.includes('modern')));
assert(r.points.some(p => p.status === 'Confirmed' && p.text.includes('Rs. 15,000')));
assert(r.missing.includes('Hosting and domain'));
assert(!r.missing.includes('Budget'));
assert(!brief(r).split('Open decisions')[0].includes('modern'), 'unclear wording must stay out of the brief');
assert(analyze('We need login. No login needed.').conflicts.length === 1);
assert(analyze('Make it blue like the sea.').points.every(p => p.text === 'Make it blue like the sea'));
assert(r.points.some(p => p.text === 'maybe payment later'), 'split at "but"');
const q = r.questions.find(x => x.name === 'Hosting and domain'), a = { [q.text]: 'Client arranges it' };
assert(brief(r, a).includes('Hosting and domain: Client arranges it'));
assert(require('./engine.js').readiness(r, a) > require('./engine.js').readiness(r));
assert(analyze('Budget is Rs. 5,000. Budget is Rs. 9,000.').conflicts.length === 1);
assert(analyze('Deliver in 2 weeks. Deliver within 5 days.').conflicts.length === 1);
console.log('All tests passed');
