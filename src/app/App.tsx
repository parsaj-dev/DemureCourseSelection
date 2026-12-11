import '@mantine/core/styles.css';
import '@fontsource-variable/figtree';
import '@fontsource-variable/fraunces';
import '../styles/tokens.css';
import '../styles/base.css';
import { MantineProvider } from '@mantine/core';
import { theme } from '../theme/theme';
import { useRoute } from './router';
import Header from './Header';
import Footer from './Footer';
import Planner from '../views/Planner/Planner';
import SavedView from '../views/Saved/SavedView';
import SharedView from '../views/Shared/SharedView';
import AboutView from '../views/About/AboutView';
import classes from './App.module.css';

export default function App() {
  const route = useRoute();

  return (
    // Light unless the visitor has picked a theme with the toggle. Mantine keeps that choice
    // in localStorage, so it survives a reload; the system setting is deliberately ignored.
    <MantineProvider theme={theme} defaultColorScheme="light">
      <div className={classes.shell}>
        <Header route={route} />
        <main className={classes.main}>
          {route.name === 'planner' && <Planner />}
          {route.name === 'saved' && <SavedView />}
          {route.name === 'about' && <AboutView />}
          {route.name === 'shared' && <SharedView payload={route.payload} />}
        </main>
        <Footer />
      </div>
    </MantineProvider>
  );
}
