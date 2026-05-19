import { CommercialProject, TalentProfile, Offer } from '../types/commercial.types';

export const MOCK_COMMERCIAL_PROJECTS: CommercialProject[] = [
  {
    id: 'c-proj-1',
    title: 'Neon Shadows',
    synopsis: 'A cyberpunk noir thriller set in a rain-drenched megacity where memories can be traded as currency.',
    format: 'movie',
    stage: 'post-production',
    budgetBand: 'medium',
    posterUrl: 'https://images.unsplash.com/photo-1614728263952-84ea256f9679?q=80&w=800&auto=format&fit=crop',
    genre: ['Sci-Fi', 'Noir', 'Thriller'],
    rating: 4.8,
    reviewCount: 124,
    studioName: 'Neon Independent',
    location: 'Cape Town / Remote',
    productionWindow: 'May - July 2026',
    targetDelivery: 'Festival cut in August 2026',
    marketStatus: 'hiring',
    watchUrl: 'mock://trailers/neon-shadows',
    communityTags: ['Cyberpunk', 'Indie Sci-Fi', 'Color Showcase'],
    openRoles: [
      {
        id: 'role-1',
        projectId: 'c-proj-1',
        title: 'Lead Colorist',
        department: 'color',
        compensationMode: 'hybrid',
        compensationDetail: '$5k + 2% Rev Share',
        requirements: ['Experience with Resolve', 'HDR grading expertise', 'Noir palette references'],
        status: 'open'
      },
      {
        id: 'role-2',
        projectId: 'c-proj-1',
        title: 'Sound Designer',
        department: 'sound',
        compensationMode: 'rev-share',
        compensationDetail: '5% Distributable Pool',
        requirements: ['Atmospheric SFX skills', 'Foley experience', 'Dolby Atmos preferred'],
        status: 'interviewing'
      }
    ]
  },
  {
    id: 'c-proj-2',
    title: 'The Silent Valley',
    synopsis: 'An atmospheric horror documentary exploring the unexplained disappearances in a remote mountain range.',
    format: 'documentary',
    stage: 'released',
    budgetBand: 'low',
    posterUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=800&auto=format&fit=crop',
    genre: ['Documentary', 'Horror', 'Mystery'],
    rating: 4.2,
    reviewCount: 89,
    studioName: 'Neon Independent',
    location: 'Drakensberg / Johannesburg',
    productionWindow: 'Completed',
    targetDelivery: 'Released on curated festival circuit',
    marketStatus: 'festival',
    watchUrl: 'mock://trailers/silent-valley',
    communityTags: ['Award Winning Shorts', 'Mystery Documentary'],
    openRoles: []
  },
  {
    id: 'c-proj-3',
    title: 'Midnight Heist',
    synopsis: 'High-octane action comedy about a group of retired thieves planning one last job at a high-security casino.',
    format: 'series',
    stage: 'pre-production',
    budgetBand: 'high',
    posterUrl: 'https://images.unsplash.com/photo-1518063319789-7217e6706b04?q=80&w=800&auto=format&fit=crop',
    genre: ['Action', 'Comedy', 'Crime'],
    rating: 4.6,
    reviewCount: 46,
    studioName: 'Universal Global',
    location: 'Johannesburg / Malta',
    productionWindow: 'June - October 2026',
    targetDelivery: 'Streamer pitch package in Q4 2026',
    marketStatus: 'hiring',
    watchUrl: 'mock://trailers/midnight-heist',
    communityTags: ['Action Comedy', 'Streaming Pitch'],
    openRoles: [
      {
        id: 'role-3',
        projectId: 'c-proj-3',
        title: 'VFX Supervisor',
        department: 'vfx',
        compensationMode: 'fixed',
        compensationDetail: '$1500/day',
        requirements: ['On-set experience', 'Houdini mastery', 'Action previs workflow'],
        status: 'open'
      },
      {
        id: 'role-3b',
        projectId: 'c-proj-3',
        title: 'Assistant Editor',
        department: 'editorial',
        compensationMode: 'fixed',
        compensationDetail: '$450/day',
        requirements: ['Avid shared storage', 'Comedy timing', 'Multicam sync'],
        status: 'open'
      }
    ]
  },
  {
    id: 'c-proj-4',
    title: 'Echoes of the Deep',
    synopsis: 'A mesmerizing underwater journey into the unexplored depths of the Mariana Trench.',
    format: 'documentary',
    stage: 'pre-production',
    budgetBand: 'medium',
    posterUrl: 'https://images.unsplash.com/photo-1551244072-5d12893278ab?q=80&w=800&auto=format&fit=crop',
    genre: ['Documentary', 'Nature'],
    rating: 4.7,
    reviewCount: 61,
    studioName: 'Metaverse Films',
    location: 'Durban / Remote',
    productionWindow: 'July - September 2026',
    targetDelivery: 'Broadcast master in November 2026',
    marketStatus: 'hiring',
    watchUrl: 'mock://trailers/echoes-deep',
    communityTags: ['Nature', 'Sound Design', 'Doc Spotlight'],
    openRoles: [
      {
        id: 'role-4',
        projectId: 'c-proj-4',
        title: 'Sound Mixer',
        department: 'sound',
        compensationMode: 'deferred',
        compensationDetail: '$3k Deferred',
        requirements: ['Underwater recording experience preferred', 'Documentary dialogue cleanup'],
        status: 'open'
      }
    ]
  },
  {
    id: 'c-proj-5',
    title: 'The Last Garden',
    synopsis: 'In a world without soil, one scientist attempts to grow the last tree on Earth.',
    format: 'animation',
    stage: 'development',
    budgetBand: 'low',
    posterUrl: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?q=80&w=800&auto=format&fit=crop',
    genre: ['Animation', 'Drama', 'Eco-Thriller'],
    rating: 4.4,
    reviewCount: 28,
    studioName: 'Prime Collective',
    location: 'Remote-first',
    productionWindow: 'Development lab in Q3 2026',
    targetDelivery: 'Proof-of-concept short',
    marketStatus: 'funding',
    watchUrl: 'mock://trailers/last-garden',
    communityTags: ['Animation', 'Eco-Thriller', 'Art Dept'],
    openRoles: [
      {
        id: 'role-5',
        projectId: 'c-proj-5',
        title: 'Background Artist',
        department: 'graphics',
        compensationMode: 'rev-share',
        compensationDetail: '2% Rev Share',
        requirements: ['Stylized painterly aesthetic', 'Environment thumbnails'],
        status: 'open'
      },
      {
        id: 'role-5b',
        projectId: 'c-proj-5',
        title: 'Composer',
        department: 'music',
        compensationMode: 'hybrid',
        compensationDetail: '$2k + backend pool',
        requirements: ['Organic synth palette', 'Animation temp scoring'],
        status: 'open'
      }
    ]
  },
  {
    id: 'c-proj-6',
    title: 'Arctic Requiem',
    synopsis: 'A haunting look at the melting ice caps through the eyes of a lone polar bear.',
    format: 'documentary',
    stage: 'post-production',
    budgetBand: 'medium',
    posterUrl: 'https://images.unsplash.com/photo-1517783999520-f068d7431a60?q=80&w=800&auto=format&fit=crop',
    genre: ['Documentary', 'Nature'],
    rating: 4.9,
    reviewCount: 77,
    studioName: 'Prime Collective',
    location: 'Reykjavik / Remote',
    productionWindow: 'Post through June 2026',
    targetDelivery: 'Climate festival submission',
    marketStatus: 'hiring',
    watchUrl: 'mock://trailers/arctic-requiem',
    communityTags: ['Rising Documentary Filmmakers', 'Color Showcase'],
    openRoles: [
      {
        id: 'role-6',
        projectId: 'c-proj-6',
        title: 'Lead Colorist',
        department: 'color',
        compensationMode: 'fixed',
        compensationDetail: '$800/day',
        requirements: ['Experience with cold palette grading', 'HDR documentary finishing'],
        status: 'open'
      }
    ]
  },
  {
    id: 'c-proj-7',
    title: 'Urban Legends',
    synopsis: 'An anthology series exploring modern folklore in a crumbling metropolis.',
    format: 'series',
    stage: 'pre-production',
    budgetBand: 'high',
    posterUrl: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?q=80&w=800&auto=format&fit=crop',
    genre: ['Horror', 'Mystery'],
    rating: 4.5,
    reviewCount: 34,
    studioName: 'Universal Global',
    location: 'London / Remote',
    productionWindow: 'Writer room + post planning',
    targetDelivery: 'Anthology pilot package',
    marketStatus: 'hiring',
    watchUrl: 'mock://trailers/urban-legends',
    communityTags: ['Horror', 'Series', 'Editorial'],
    openRoles: [
      {
        id: 'role-7',
        projectId: 'c-proj-7',
        title: 'Editor',
        department: 'editorial',
        compensationMode: 'hybrid',
        compensationDetail: '$500/day + 1% backend',
        requirements: ['Sharp rhythmic editing style', 'Anthology continuity'],
        status: 'open'
      }
    ]
  },
  {
    id: 'c-proj-8',
    title: 'Glass Orchestra',
    synopsis: 'A lyrical short film where a deaf dancer experiences a city through vibration, light, and movement.',
    format: 'short',
    stage: 'production',
    budgetBand: 'ultra-low',
    posterUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?q=80&w=800&auto=format&fit=crop',
    genre: ['Drama', 'Short Film', 'Music'],
    rating: 4.3,
    reviewCount: 19,
    studioName: 'Prime Collective',
    location: 'Cape Town',
    productionWindow: 'Weekend shoot block',
    targetDelivery: 'Short-film festival master',
    marketStatus: 'hiring',
    watchUrl: 'mock://trailers/glass-orchestra',
    communityTags: ['Award Winning Shorts', 'Music'],
    openRoles: [
      {
        id: 'role-8',
        projectId: 'c-proj-8',
        title: 'Music Editor',
        department: 'music',
        compensationMode: 'fixed',
        compensationDetail: '$650 flat',
        requirements: ['Rhythmic edit sense', 'Accessibility-conscious mix notes'],
        status: 'open'
      }
    ]
  }
];

export const MOCK_TALENT: TalentProfile[] = [
  {
    id: 'talent-1',
    userId: 'user-1',
    name: 'Sarah Jenkins',
    role: 'Senior Editor',
    department: 'editorial',
    bio: 'Award-winning editor specializing in narrative features and music videos. 10+ years experience.',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop',
    reelUrl: 'mock://reels/sarah-jenkins',
    skills: ['Avid', 'Premiere Pro', 'Storytelling', 'VFX workflow'],
    availability: 'available',
    location: 'Cape Town, ZA',
    rating: 4.9,
    reviewCount: 32,
    completedDeals: 18,
    avgCloseDays: 5,
    dayRate: '$650/day',
    portfolioUrl: 'https://example.com/sarah-jenkins',
    showreelTitle: 'Narrative Editorial Reel 2026',
    showreelImageUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=1200&auto=format&fit=crop',
    verifiedCredits: [
      { id: 'vc-1', projectId: 'c-proj-2', projectTitle: 'The Silent Valley', role: 'Editor', year: 2025 },
      { id: 'vc-2', projectId: 'c-proj-7', projectTitle: 'Urban Legends', role: 'Pilot Editor', year: 2026 }
    ],
    reviews: [
      { id: 'rev-sj-1', reviewerName: 'Amelia Reed', reviewerTitle: 'Producer, Neon Independent', rating: 5, comment: 'Sarah brought emotional clarity to a very complicated documentary structure.' },
      { id: 'rev-sj-2', reviewerName: 'Theo Blake', reviewerTitle: 'Showrunner, Urban Legends', rating: 5, comment: 'Fast, calm under pressure, and excellent with version discipline.' }
    ]
  },
  {
    id: 'talent-2',
    userId: 'user-2',
    name: 'Marcus Chen',
    role: 'Colorist',
    department: 'color',
    bio: 'Passionate about visual language and technical precision in HDR workflows.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
    reelUrl: 'mock://reels/marcus-chen',
    skills: ['DaVinci Resolve', 'Baselight', 'ACES', 'Color Science'],
    availability: 'busy',
    location: 'Johannesburg, ZA',
    rating: 4.9,
    reviewCount: 44,
    completedDeals: 15,
    avgCloseDays: 4,
    dayRate: '$900/day',
    portfolioUrl: 'https://example.com/marcus-chen',
    showreelTitle: 'HDR Noir + Nature Grade Reel',
    showreelImageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=1200&auto=format&fit=crop',
    verifiedCredits: [
      { id: 'vc-3', projectId: 'c-proj-1', projectTitle: 'Neon Shadows', role: 'Colorist', year: 2026 },
      { id: 'vc-3b', projectId: 'c-proj-6', projectTitle: 'Arctic Requiem', role: 'Finishing Colorist', year: 2026 }
    ],
    reviews: [
      { id: 'rev-mc-1', reviewerName: 'Nadia Cross', reviewerTitle: 'Post Supervisor, Prime Collective', rating: 5, comment: 'Marcus understands story, not just scopes. His HDR passes are consistently excellent.' },
      { id: 'rev-mc-2', reviewerName: 'Liam Stone', reviewerTitle: 'Director, Neon Shadows', rating: 5, comment: 'He gave the project its visual identity.' }
    ]
  },
  {
    id: 'talent-3',
    userId: 'user-3',
    name: 'Elena Rodriguez',
    role: 'Sound Designer',
    department: 'sound',
    bio: 'Specializing in immersive audio experiences and Foley art.',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    reelUrl: 'mock://reels/elena-rodriguez',
    skills: ['Pro Tools', 'Sound Design', 'Foley', 'Dolby Atmos'],
    availability: 'available',
    location: 'Remote / Madrid',
    rating: 4.8,
    reviewCount: 26,
    completedDeals: 12,
    avgCloseDays: 6,
    dayRate: '$700/day',
    portfolioUrl: 'https://example.com/elena-rodriguez',
    showreelTitle: 'Immersive Sound Design Reel',
    showreelImageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=1200&auto=format&fit=crop',
    verifiedCredits: [
      { id: 'vc-4', projectId: 'c-proj-4', projectTitle: 'Echoes of the Deep', role: 'Sound Mixer', year: 2025 },
      { id: 'vc-4b', projectId: 'c-proj-1', projectTitle: 'Neon Shadows', role: 'Sound Designer', year: 2026 }
    ],
    reviews: [
      { id: 'rev-er-1', reviewerName: 'Mika Torres', reviewerTitle: 'Director, Echoes of the Deep', rating: 5, comment: 'Elena turned difficult field recordings into an emotional soundscape.' }
    ]
  },
  {
    id: 'talent-4',
    userId: 'user-4',
    name: 'David Kim',
    role: 'VFX Artist',
    department: 'vfx',
    bio: 'Generalist with a focus on photorealistic environments and compositing.',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop',
    reelUrl: 'mock://reels/david-kim',
    skills: ['Nuke', 'Houdini', 'Maya', 'Compositing'],
    availability: 'available',
    location: 'Seoul / Remote',
    rating: 4.7,
    reviewCount: 21,
    completedDeals: 9,
    avgCloseDays: 7,
    dayRate: '$850/day',
    portfolioUrl: 'https://example.com/david-kim',
    showreelTitle: 'Action VFX + Set Extension Reel',
    showreelImageUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?q=80&w=1200&auto=format&fit=crop',
    verifiedCredits: [
      { id: 'vc-5', projectId: 'c-proj-3', projectTitle: 'Midnight Heist', role: 'VFX Supervisor', year: 2026 },
      { id: 'vc-5b', projectId: 'c-proj-1', projectTitle: 'Neon Shadows', role: 'Compositor', year: 2026 }
    ],
    reviews: [
      { id: 'rev-dk-1', reviewerName: 'Mason Cole', reviewerTitle: 'VFX Producer, Universal Global', rating: 5, comment: 'Excellent previs judgement and reliable delivery on complex composites.' }
    ]
  },
  {
    id: 'talent-5',
    userId: 'user-5',
    name: 'Priya Nair',
    role: 'Composer',
    department: 'music',
    bio: 'Composer and music editor blending orchestral textures with experimental synth palettes.',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop',
    reelUrl: 'mock://reels/priya-nair',
    skills: ['Scoring', 'Music Editing', 'Synth Design', 'Orchestration'],
    availability: 'available',
    location: 'Mumbai / Remote',
    rating: 4.8,
    reviewCount: 18,
    completedDeals: 7,
    avgCloseDays: 5,
    dayRate: '$600/day',
    portfolioUrl: 'https://example.com/priya-nair',
    showreelTitle: 'Hybrid Score Reel',
    showreelImageUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1200&auto=format&fit=crop',
    verifiedCredits: [
      { id: 'vc-6', projectId: 'c-proj-5', projectTitle: 'The Last Garden', role: 'Composer', year: 2026 },
      { id: 'vc-7', projectId: 'c-proj-8', projectTitle: 'Glass Orchestra', role: 'Music Editor', year: 2026 }
    ],
    reviews: [
      { id: 'rev-pn-1', reviewerName: 'Carla Venter', reviewerTitle: 'Director, Glass Orchestra', rating: 5, comment: 'Priya scored around silence and movement beautifully.' }
    ]
  },
  {
    id: 'talent-6',
    userId: 'user-6',
    name: 'Noah Brooks',
    role: 'Production Designer',
    department: 'graphics',
    bio: 'World builder for stylized animation and grounded genre environments.',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=200&auto=format&fit=crop',
    reelUrl: 'mock://reels/noah-brooks',
    skills: ['Concept Art', 'Set Design', 'World Building', 'Look Books'],
    availability: 'busy',
    location: 'London, UK',
    rating: 4.6,
    reviewCount: 15,
    completedDeals: 8,
    avgCloseDays: 8,
    dayRate: '$750/day',
    portfolioUrl: 'https://example.com/noah-brooks',
    showreelTitle: 'World Building Portfolio',
    showreelImageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1200&auto=format&fit=crop',
    verifiedCredits: [
      { id: 'vc-8', projectId: 'c-proj-5', projectTitle: 'The Last Garden', role: 'Production Designer', year: 2026 }
    ],
    reviews: [
      { id: 'rev-nb-1', reviewerName: 'Ivy Hart', reviewerTitle: 'Producer, Prime Collective', rating: 5, comment: 'Noah gave our small animation a large, coherent world.' }
    ]
  }
];

export const MOCK_OFFERS: Offer[] = [
  {
    id: 'off-1',
    roleId: 'role-2',
    projectId: 'c-proj-1',
    talentId: 'talent-1',
    compensationMode: 'rev-share',
    terms: '5% of net receipts after platform fee and distributor recoupment.',
    status: 'pending',
    createdAt: new Date().toISOString()
  }
];
