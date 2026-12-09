export default {
  slug: 'lanternrow',
  title: 'LanternRow',
  categories: ['3D environment design', 'Game development'],
  status: 'in-progress',
  date: '[[TODO: start month and year]]',
  platforms: [],
  featured: false,

  summary:
    'A winter hangout map set in a 1990s courtyard. Players get their own apartments. I build the rusted props and the snow in Blender.',

  overview: [
    "LanternRow is a hangout game. Players meet in a snowy courtyard between old apartment blocks and get their own apartments in the buildings. The look is the 1990s: rusted metal, worn surfaces, dirty snow. It's still in development. I build the environment; another person does the roads.",
  ],

  role:
    "I'm building the map's environment: the 90s-style models in Blender and the snow. Another person is handling the roads. [[TODO: confirm. Are you also scripting the apartment system? Who owns the project?]]",

  tools: ['Blender', 'Roblox Studio'],

  decisions: [
    {
      title: 'Snow as real 3D relief, not a texture',
      body: 'Flat snow textures look like a picture on the ground. I model the snow as meshes in Blender so it has actual height: rough in some places, flatter in others, and dirtier where people walk.',
    },
    {
      title: 'Worn, detailed models instead of clean single-colour ones',
      body: 'The 90s setting only works if objects look used, so models get rust and wear rather than flat colours.',
    },
    {
      title: 'Snow on props placed unevenly',
      body: 'Not every object gets a snow cap. Leaving some bare makes the scene feel less copy-pasted.',
    },
    {
      title: 'Keep changes easy to undo',
      body: 'The map is still changing, so I build in pieces I can swap or remove later.',
    },
  ],

  challenges:
    'Getting snow to look natural was harder than expected. Snow built from separate pieces leaves gaps at fences and road edges and jumps in height between pieces, so I moved towards building it in Blender as one continuous surface with smooth transitions. [[TODO: confirm, and add anything about performance or importing meshes into Studio]]',

  learned: [
    'How to model for a game engine rather than for a still render. [[TODO: confirm, e.g. polygon limits, importing meshes into Studio]]',
    'That atmosphere comes from small details: rust, dirty snow, uneven edges.',
  ],

  links: [],

  // An illustration of the mood (not a screenshot) until real screenshots exist.
  cover: { src: '/images/projects/lanternrow/courtyard.svg', alt: 'Illustration: a 1990s courtyard of Soviet panel blocks on a winter evening, with a playground, garages and a street lamp', caption: 'Illustration of the mood, not a screenshot' },
  gallery: [],
};
