// The stories on the shelf. The first is the player's own; in the others the player is somebody else, with a goal of their own.
//   id: its name in the save, never to be changed. hero: who the player is (story-cast.js). wear: everybody whose clothes have to be ready. art: pictures are story/<art>1.jpg and so on, <art>end.jpg after the last episode. cover: the picture on the shelf. end: the title of the last screen
//   A story is a list of episodes, written like the ones in story-script.js. songs: { scene, fight } are the player's own songs, see tunes.js.
import { EPISODES } from './story-script.js';
import { LIONS } from './book-lions.js';
import { RUNNIN } from './book-runnin.js';
import { HOUSE } from './book-house.js';
export const BOOKS = [
  { id: 'starless', name: 'Starless', mark: '星', color: '#a58cff', hero: null, art: '', cover: '8.jpg', eps: EPISODES },
  { id: 'lions', name: 'Lions & Tigers', mark: '獅', color: '#ffb02e', hero: 'temba', wear: ['temba', 'cub', 'saya', 'kiba', 'boro', 'brakk', 'thug'], art: 'lions', cover: 'lionscover.jpg', end: 'Everybody walks out', eps: LIONS },
  { id: 'runnin', name: 'Runnin\u2019', mark: '走', color: '#4dffd2', hero: 'nix', wear: ['nix', 'morrow', 'dealer', 'hound'], art: 'runnin', cover: 'runnincover.jpg', end: 'Delivered', eps: RUNNIN },
  { id: 'house', name: 'Love don\u2019t live here', mark: '家', color: '#8fc4ff', hero: 'oren', wear: ['oren', 'pip', 'mirae', 'masked', 'vask', 'soldier'], art: 'house', cover: 'housecover.jpg', end: 'Somebody\u2019s home', eps: HOUSE },
];
