// Built-in competency sets. Each one is a template: the user's copy of a set can be
// edited freely, and "Reset" in Settings restores it to the template below.

export interface CompetencyTemplate {
  id: string;
  name: string;
  description: string;
}

export interface Preset {
  id: string;
  name: string;
  summary: string;
  competencies: CompetencyTemplate[];
}

const fromList = (prefix: string, items: [string, string][]): CompetencyTemplate[] =>
  items.map(([name, description]) => ({
    id: `${prefix}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
    name,
    description,
  }));

export const presets: Preset[] = [
  {
    id: 'default',
    name: 'Default',
    summary: 'General behavioral competencies that most companies ask about.',
    // Keep these IDs stable: saved data from before sets existed refers to them.
    competencies: [
      { id: 'leadership', name: 'Leadership', description: 'Demonstrating leadership qualities and taking initiative' },
      { id: 'teamwork', name: 'Teamwork', description: 'Working effectively with others to achieve common goals' },
      { id: 'problem-solving', name: 'Problem Solving', description: 'Analyzing issues and creating effective solutions' },
      { id: 'communication', name: 'Communication', description: 'Clearly conveying information and ideas' },
      { id: 'adaptability', name: 'Adaptability', description: 'Responding positively to change and uncertainty' },
    ],
  },
  {
    id: 'amazon',
    name: 'Amazon',
    summary: "Amazon's 16 Leadership Principles. Every behavioral round maps questions to these.",
    competencies: fromList('amazon', [
      ['Customer Obsession', 'Start with the customer and work backwards; earn and keep customer trust.'],
      ['Ownership', 'Think long term, act on behalf of the whole company, and never say "that\'s not my job."'],
      ['Invent and Simplify', 'Expect and require innovation, find ways to simplify, and look for new ideas everywhere.'],
      ['Are Right, A Lot', 'Have strong judgment and good instincts; seek diverse perspectives and work to disconfirm your beliefs.'],
      ['Learn and Be Curious', 'Never stop learning, always seek to improve, and explore new possibilities.'],
      ['Hire and Develop the Best', 'Raise the performance bar with every hire and promotion; coach and develop others.'],
      ['Insist on the Highest Standards', 'Hold relentlessly high standards and fix problems so they stay fixed.'],
      ['Think Big', 'Create and communicate a bold direction that inspires results.'],
      ['Bias for Action', 'Speed matters; many decisions are reversible and do not need extensive study. Take calculated risks.'],
      ['Frugality', 'Accomplish more with less; constraints breed resourcefulness and invention.'],
      ['Earn Trust', 'Listen attentively, speak candidly, treat others respectfully, and be vocally self-critical.'],
      ['Dive Deep', 'Operate at all levels, stay connected to the details, and audit frequently.'],
      ['Have Backbone; Disagree and Commit', 'Respectfully challenge decisions you disagree with, then commit wholly once decided.'],
      ['Deliver Results', 'Focus on the key inputs, deliver with the right quality and on time, and rise to setbacks.'],
      ["Strive to be Earth's Best Employer", 'Create a safer, more productive, more diverse and more just work environment; lead with empathy.'],
      ['Success and Scale Bring Broad Responsibility', 'Be humble and thoughtful about secondary effects of your actions on customers, communities and the world.'],
    ]),
  },
  {
    id: 'google',
    name: 'Google',
    summary: 'The "Googleyness & Leadership" attributes assessed in Google\'s behavioral interviews.',
    competencies: fromList('google', [
      ['Thriving in Ambiguity', 'Make progress and good decisions when the problem, data or direction is unclear.'],
      ['Valuing Feedback', 'Seek out, give and act on feedback; show how you grew from it.'],
      ['Challenging the Status Quo', 'Question assumptions and push for better ways of doing things.'],
      ['Putting the User First', 'Ground decisions in what is best for users, even when it is harder.'],
      ['Doing the Right Thing', 'Act ethically and with integrity, especially under pressure.'],
      ['Caring About the Team', 'Support teammates, share credit, and help others succeed.'],
      ['Emergent Leadership', 'Step up to lead when needed without formal authority, then step back when others are better placed.'],
      ['Collaboration & Inclusion', 'Work effectively across teams and backgrounds and include diverse perspectives.'],
    ]),
  },
  {
    id: 'meta',
    name: 'Meta',
    summary: "Signals Meta's behavioral interview evaluates, shaped by values like Move Fast and Focus on Long-Term Impact.",
    competencies: fromList('meta', [
      ['Driving Results', 'Deliver measurable impact, prioritize what matters most, and move fast.'],
      ['Resolving Conflict', 'Work through disagreements directly and respectfully to reach a good outcome.'],
      ['Embracing Ambiguity', 'Make progress in unstructured situations without waiting for perfect information.'],
      ['Proactivity', 'Spot problems and opportunities and act on them without being asked.'],
      ['Perseverance', 'Push through obstacles and setbacks to see hard work to completion.'],
      ['Growth & Self-Awareness', 'Know your strengths and weaknesses, learn from mistakes and seek feedback.'],
      ['Communicating Effectively', 'Be direct and clear, tailor the message to the audience, and respect colleagues.'],
      ['Long-Term Impact', 'Make decisions that create lasting value, not just short-term wins.'],
    ]),
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    summary: "Microsoft's culture (growth mindset and core values) and its leadership principles.",
    competencies: fromList('microsoft', [
      ['Growth Mindset', 'Be a learn-it-all, not a know-it-all: stay curious, take risks and learn from failure.'],
      ['Customer Obsessed', 'Learn about customers and their needs, and solve their problems proactively.'],
      ['Diverse and Inclusive', 'Seek out different perspectives and make sure everyone feels included and heard.'],
      ['One Microsoft', 'Collaborate across team and org boundaries toward a shared goal.'],
      ['Making a Difference', 'Deliver work that has real impact for customers, the company and the world.'],
      ['Create Clarity', 'Bring clarity to complex or ambiguous situations so others can act.'],
      ['Generate Energy', 'Build momentum and motivate others, even through difficult times.'],
      ['Deliver Success', 'Find a way to make things happen and drive outcomes to completion.'],
    ]),
  },
];

export const getPreset = (id: string | undefined) => presets.find((p) => p.id === id);
