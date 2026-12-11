import { REPO_URL } from './links';
import classes from './Footer.module.css';

function Footer() {
  return (
    <footer className={classes.footer}>
      <span>Runs in your browser. Your course data never leaves this device.</span>
      <span>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          Source
        </a>
        {' · '}
        <a href="https://parsaj.dev" target="_blank" rel="noreferrer">
          parsaj.dev
        </a>
      </span>
    </footer>
  );
}

export default Footer;
