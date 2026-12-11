import { setupTheme } from './theme';

const chamber = document.body.dataset.chamber;
if (chamber && new URLSearchParams(location.search).get('view') !== 'archive') {
  location.replace(chamber);
} else {
  setupTheme();
}
