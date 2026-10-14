/**
 * SEED DATA — website content recovered from the original deployment (https://3s-sports.vercel.app/)
 * plus the details supplied in the project brief. Admins can edit all of it in the portal.
 * Items marked "review" are reasonable descriptions of the academy's own photos and should be
 * confirmed by the academy before launch.
 */
const img = (name) => ({ url: `/media/site/${name}.webp`, provider: 'static' });

export const settings = {
  academyName: '3S Sports Cricket Academy',
  tagline: 'Train. Perform. Excel. The Digital Way.',
  hero: {
    title: 'Build your game. Own your future.',
    subtitle:
      'Develop your skills, strengthen your mindset, and take your cricket journey to the next level with 3S Sports Cricket Academy.',
    image: img('hero-players'),
  },
  about: {
    intro:
      '3S SPORTS Cricket Academy is a professional coaching center dedicated to nurturing young talent with structured training programs, certified coaches, and world-class facilities. Our mission is to develop skilled, confident, and disciplined cricketers who excel on and off the field.',
    vision: 'To create a generation of technically sound and mentally strong cricketers who can compete at national and international levels.',
    mission: 'To provide structured, personalized coaching through technology-driven performance tracking and mentoring.',
    philosophy:
      'We combine the wisdom of traditional coaching with advanced performance techniques. Our focus is on nurturing not just skilled cricketers, but disciplined, confident and resilient athletes.',
    methodology:
      'Expert coaching combined with performance-focused techniques — every session is designed to make your game sharper, faster and smarter, with progress tracked digitally so players and coaches can see improvement over time.',
  },
  mentor: {
    name: 'Sachin Suryavanshi',
    designation: 'Head Coach & Mentor',
    message:
      'As the Head Coach and Mentor at 3S Sports Cricket Academy, my mission is to nurture not just skilled cricketers, but disciplined, confident, and resilient athletes. We combine the wisdom of traditional coaching with advanced performance techniques to help every player unlock their true potential.',
    photo: { url: '/media/coaches/sachin.webp', provider: 'static' },
  },
  contact: {
    phone: '+91 97026 06869',
    email: 'info@3sportsacademy.com',
    // Location from the original site's embedded map.
    mapLabel: 'Jhansi Ki Rani Maidan',
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3771.088818351099!2d73.01043987466481!3d19.059832152481004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7c1fd6c9f48f9%3A0x561150caa16b8925!2sJhansi%20ki%20Rani%20maidan!5e0!3m2!1sen!2sin!4v1760850810216!5m2!1sen!2sin',
  },
  social: {
    instagram: 'https://www.instagram.com/3ssportscricket',
    youtube: 'https://www.youtube.com/@3S_Sports_Academy.',
    facebook: 'https://www.facebook.com/3sportsacademy',
  },
  stats: [], // Intentionally empty: add only verified numbers.
  trainingLevels: [
    { title: 'Beginner Batch', description: 'For ages 8–12. Focus on fundamentals, grip, stance, and basic fitness.' },
    { title: 'Intermediate Batch', description: 'For ages 13–17. Advanced batting, bowling drills, and field awareness.' },
    { title: 'Advanced Batch', description: 'For state/national-level players focusing on strategy, mental strength, and match simulations.' },
  ],
  footerCredit: 'Designed by Gopalkrishnan S',
};

export const programs = [
  {
    title: 'Batting Mastery',
    slug: 'batting-mastery',
    summary: 'Perfect your stance, shot selection, and power hitting.',
    description: 'Technical batting coaching in the nets and on the ground, building a reliable technique that holds up under match pressure.',
    objectives: ['Build a balanced stance, grip and head position', 'Improve shot selection against pace and spin', 'Develop timing and controlled power hitting', 'Run well between the wickets and build an innings'],
    skills: ['Stance & grip', 'Footwork', 'Shot selection', 'Power hitting', 'Playing spin'],
    level: 'All levels',
    image: img('program-batting'),
    order: 1,
  },
  {
    title: 'Bowling Accuracy',
    slug: 'bowling-accuracy',
    summary: 'Master pace, swing, spin, and line control.',
    description: 'Focused bowling work on action, rhythm and control so bowlers can hit their areas consistently and adapt to match situations.',
    objectives: ['Develop a repeatable run-up and bowling action', 'Control line and length consistently', 'Learn swing, seam and spin variations', 'Plan overs for different match situations'],
    skills: ['Run-up & action', 'Line & length', 'Swing & seam', 'Spin variations'],
    level: 'All levels',
    image: img('program-bowling'),
    order: 2,
  },
  {
    title: 'Fielding Focus',
    slug: 'fielding-focus',
    summary: 'Sharpen your reflexes, agility, and catching skills.',
    description: 'High-repetition fielding drills that make players safer catchers, quicker in the field and more accurate with their throws.',
    objectives: ['Take catches safely in different positions', 'Field the ball cleanly on the ground', 'Throw accurately to the keeper and bowler', 'Read the game and anticipate the ball'],
    skills: ['Catching', 'Ground fielding', 'Throwing accuracy', 'Agility & reflexes'],
    level: 'All levels',
    image: img('program-fielding'),
    order: 3,
  },
  {
    title: 'Fitness & Conditioning',
    slug: 'fitness-conditioning',
    summary: 'Enhance endurance and build athletic strength.',
    description: 'Cricket-specific conditioning that supports performance across a full day of cricket and helps reduce the risk of injury.',
    objectives: ['Build endurance for long sessions and matches', 'Improve speed and agility between the wickets and in the field', 'Develop functional strength', 'Warm up, cool down and recover properly'],
    skills: ['Endurance', 'Speed', 'Agility', 'Strength', 'Mobility'],
    level: 'All levels',
    image: img('program-fitness'),
    order: 4,
  },
];

export const coaches = [
  { name: 'Sachin Suryavanshi', designation: 'Head Coach & Mentor', experience: '10+ Years', isHeadCoach: true, photo: { url: '/media/coaches/sachin.webp', provider: 'static' }, order: 1 },
  { name: 'Mahesh Bharambe', designation: 'Coach', experience: '4+ Years', photo: { url: '/media/coaches/mahesh.webp', provider: 'static' }, order: 2 },
  { name: 'Siddhesh Darde', designation: 'Coach', experience: '4+ Years', photo: { url: '/media/coaches/siddesh.webp', provider: 'static' }, order: 3 },
  { name: 'Rahul Bhagat', designation: 'Coach', experience: '4+ Years', photo: { url: '/media/coaches/rahulsir.webp', provider: 'static' }, order: 4 },
  { name: 'Sudarshan Bansode', designation: 'Coach', experience: '4+ Years', photo: { url: '/media/coaches/sudarshan.webp', provider: 'static' }, order: 5 },
];

export const testimonials = [
  { name: 'Rahul Sharma', text: 'The coaches are amazing! My batting improved in just 2 months.', rating: 5, order: 1 },
  { name: 'Ananya Patel', text: 'Professional environment with digital performance tracking.', rating: 5, order: 2 },
  { name: 'Ravi Desai', text: 'Great academy with real-time stats and video analysis!', rating: 4, order: 3 },
];

// review: descriptions are based on the academy's own facility photos.
export const facilities = [
  { title: 'Academy Ground', description: 'Open ground used for match practice, fielding drills and conditioning work.', image: img('facility-ground'), order: 1 },
  { title: 'Net Practice', description: 'Netted practice lanes for focused batting and bowling sessions.', image: img('facility-nets'), order: 2 },
  { title: 'Turf Practice Area', description: 'Artificial turf area used for drills and group training.', image: img('facility-turf'), order: 3 },
  { title: 'Practice Pitch', description: 'Pitch used for practice matches and match simulation.', image: img('facility-pitch'), order: 4 },
  { title: 'Training Equipment', description: 'Batting, bowling and fielding equipment used during coached sessions.', image: img('facility-equipment'), order: 5 },
  { title: 'Fitness & Conditioning', description: 'Warm-up, mobility and conditioning work on the ground.', image: img('program-fitness'), order: 6 },
];

export const metrics = [
  { key: 'runs', label: 'Runs scored', category: 'batting', unit: 'runs', min: 0, order: 1 },
  { key: 'ballsFaced', label: 'Balls faced', category: 'batting', unit: 'balls', min: 0, order: 2 },
  { key: 'fours', label: 'Fours', category: 'batting', min: 0, order: 3 },
  { key: 'sixes', label: 'Sixes', category: 'batting', min: 0, order: 4 },
  { key: 'battingTechnique', label: 'Technique rating', category: 'batting', type: 'rating', min: 1, max: 10, order: 5 },
  { key: 'oversBowled', label: 'Overs bowled', category: 'bowling', unit: 'overs', min: 0, order: 1 },
  { key: 'runsConceded', label: 'Runs conceded', category: 'bowling', unit: 'runs', min: 0, higherIsBetter: false, order: 2 },
  { key: 'wickets', label: 'Wickets', category: 'bowling', min: 0, max: 10, order: 3 },
  { key: 'bowlingAccuracy', label: 'Line & length accuracy', category: 'bowling', type: 'rating', min: 1, max: 10, order: 4 },
  { key: 'catchesTaken', label: 'Catches taken', category: 'fielding', min: 0, order: 1 },
  { key: 'catchesAttempted', label: 'Catches attempted', category: 'fielding', min: 0, order: 2 },
  { key: 'throwAccuracy', label: 'Throwing accuracy', category: 'fielding', unit: '%', min: 0, max: 100, order: 3 },
  { key: 'fieldingAgility', label: 'Agility rating', category: 'fielding', type: 'rating', min: 1, max: 10, order: 4 },
  { key: 'sprint20m', label: '20 m sprint', category: 'fitness', unit: 's', min: 0, higherIsBetter: false, order: 1 },
  { key: 'yoyoLevel', label: 'Yo-Yo test level', category: 'fitness', unit: 'level', min: 0, order: 2 },
  { key: 'agilityTest', label: 'Agility (T-test)', category: 'fitness', unit: 's', min: 0, higherIsBetter: false, order: 3 },
  { key: 'pushUps', label: 'Push-ups (1 min)', category: 'fitness', unit: 'reps', min: 0, order: 4 },
  { key: 'enduranceRating', label: 'Endurance rating', category: 'fitness', type: 'rating', min: 1, max: 10, order: 5 },
];
