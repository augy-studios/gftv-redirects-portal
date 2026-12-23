// Liquid glass on the navigation bar, the phone menu, the update bar, toasts
// and dialogs. Content cards stay plain. High or Low is picked in the
// Appearance dialog.
import { startGlass } from './glass-page.js';

startGlass({
    shapes: false, // the home page has its own
    lens: ['#navbar', '.mobile-nav-drawer', '.update-notice', '.toast', '.modal'],
});
