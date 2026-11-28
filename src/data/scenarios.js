export const SCENARIOS = [
  {
    id: 'aristocrats',
    posture: ['Own distribution and trust', 'Secure privileged access', 'Sell human-led assurance'],
    title: 'AI Aristocrats',
    alias: 'Concentration wins',
    quadrant: 'High progress · Low trust',
    tone: '#ff5ccf',
    tone2: '#b69cff',
    thesis:
      'AI advances faster than organizations or society can absorb. A few labs and countries control frontier access; displacement outpaces retraining; human-backed experiences become a luxury good.',
    economy:
      'Winner-take-most compute and data. Wharton cites PwC’s finding that 20% of enterprises capture 74% of AI’s value. Scarce frontier talent clusters around dominant providers.',
    society:
      'Trust erodes, accountability is contested, and young workers lose the entry-level ladders that used to build expertise. “Human-backed” becomes a premium signal.',
    builder:
      'Do not compete on raw model access. Own distribution, a trusted workflow, proprietary context or a human-led service that customers can audit.',
    signals: [
      'Frontier models solve previously unsolved math/science problems',
      'Sweeping big-tech layoffs framed as AI-driven',
      'Less than half of U.S. adults trust AI for key decisions',
      'A small set of firms captures most of the value',
    ],
    sourceKeys: ['wharton'],
    scene: {
      palette: ['#ff5ccf', '#b69cff', '#5b2bff'],
      fog: '#10051a',
      turbulence: 0.55,
      spin: 0.08,
      cluster: 'tight',
    },
  },
  {
    id: 'symbiotic',
    posture: ['Build human-agent interfaces', 'Price outcomes, not hours', 'Make agents auditable'],
    title: 'Sentient & Symbiotic',
    alias: 'Abundance, widely shared',
    quadrant: 'High progress · High trust',
    tone: '#5ee7ff',
    tone2: '#9dff8a',
    thesis:
      'Highly advanced AI emerges from a diverse ecosystem of labs, startups, universities and open-source communities. AGI-like capability becomes broadly accessible; humans and agents work as hybrid teams.',
    economy:
      'Token costs fall, capability diffuses, and revenue shifts from hours worked to outcomes delivered. Incumbents must reinvent their operating models; AI-first competitors reset customer expectations.',
    society:
      'Personalized learning makes reskilling available to nearly everyone. Trust grows because systems are auditable and humans remain accountable for consequential decisions.',
    builder:
      'Build the interface between human judgment and capable agents: evaluations, permissions, provenance, escalation and outcome-based pricing.',
    signals: [
      'The U.S.–China model gap narrows',
      'Token costs fall ~80% per year for established capabilities',
      '76% of consumers are comfortable interacting with AI',
      '67% of regular AI users report higher job satisfaction',
    ],
    sourceKeys: ['wharton'],
    scene: {
      palette: ['#5ee7ff', '#9dff8a', '#2f6bff'],
      fog: '#03111a',
      turbulence: 0.16,
      spin: 0.035,
      cluster: 'orbit',
    },
  },
  {
    id: 'winter',
    posture: ['Preserve cash and focus', 'Sell reliability and security', 'Keep a human fallback'],
    title: 'AI Winter Part 2',
    alias: 'Trust collapse / regulatory brake',
    quadrant: 'Low progress · Low trust',
    tone: '#7f9bc4',
    tone2: '#43506b',
    thesis:
      'The promise runs ahead of practical impact. High-profile failures, poor reliability and disappointing returns erode confidence. Funding retreats; regulation slows experimentation; agents become a feature, not a platform.',
    economy:
      'Wharton cites McKinsey’s finding that only 6% of companies report significant financial impact from AI despite nearly $1T in infrastructure investment. Stand-alone AI platforms struggle; traditional ML still delivers.',
    society:
      'Bad actors exploit AI for fraud, cyberattacks and misinformation. Workers see less reason to acquire advanced AI skills; specialists move into other fields.',
    builder:
      'Sell reliability, security, cost control and human fallback. In a trust winter, the boring product that works every day beats the demo that dazzles once.',
    signals: [
      'Rogue-agent incidents and high-profile AI failures',
      'Enterprise ROI stays concentrated in a small minority',
      'Funding retreats; consolidation around incumbents',
      'Restrictive regulation slows deployment',
    ],
    sourceKeys: ['wharton'],
    scene: {
      palette: ['#7f9bc4', '#43506b', '#93a6c9'],
      fog: '#050912',
      turbulence: 0.08,
      spin: 0.012,
      cluster: 'drift',
    },
  },
  {
    id: 'efficient',
    posture: ['Automate the workflow', 'Measure return on AI', 'Certify provenance and oversight'],
    title: 'Efficient Evolution',
    alias: 'Bounded utility wins',
    quadrant: 'Low progress · High trust',
    tone: '#ffc857',
    tone2: '#9dff8a',
    thesis:
      'AI improves steadily and earns trust through measurable results. Content, coding, knowledge assistance and support become more efficient; complex, high-risk work keeps human oversight.',
    economy:
      'Efficiency gains compound across the stack. Providers consolidate around economical solutions; training programs reduce talent bottlenecks; most companies adopt hybrid working models.',
    society:
      'Customers accept blended AI/human experiences when they understand where AI is used and can reach a person. Provenance and IP protections improve; regulation is predictable.',
    builder:
      'Automate the workflow, not the accountability. Measure return on AI including integration, supervision, errors and workforce transition.',
    signals: [
      'Repeatable, measured productivity gains',
      'AI assistance raises issues resolved per hour ~15% in support',
      'Clear provenance and human escalation become default',
      'Regulation is predictable enough to support investment',
    ],
    sourceKeys: ['wharton'],
    scene: {
      palette: ['#ffc857', '#9dff8a', '#5ee7ff'],
      fog: '#0d0a04',
      turbulence: 0.2,
      spin: 0.045,
      cluster: 'grid',
    },
  },
];

export const getScenario = (id) => SCENARIOS.find((s) => s.id === id) || SCENARIOS[1];
