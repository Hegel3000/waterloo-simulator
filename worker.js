importScripts('sim.js');
onmessage = function (e) {
  var m = e.data;
  if (m.cmd === 'many') { postMessage({ id: m.id, res: WSim.many(m.p, m.n, m.seed, m.keep) }); }
  else if (m.cmd === 'batch') {
    var out = {};
    for (var i = 0; i < m.jobs.length; i++) {
      var j = m.jobs[i], r = WSim.many(j.p, m.n, m.seed);
      out[j.key] = { pr: r.pr, score: r.score, h: r.h };
      postMessage({ id: m.id, prog: (i + 1) / m.jobs.length });
    }
    postMessage({ id: m.id, res: out });
  }
};
