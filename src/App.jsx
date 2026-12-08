import Nav from "./components/Nav";
import Hero from "./components/Hero";
import Talento from "./components/Talento";
import About from "./components/About";
import Services from "./components/Services";
import Videos from "./components/Videos";
import Projects from "./components/Projects";
import TikTokReels from "./components/TikTokReels";
import Socials from "./components/Socials";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import FloatingWhatsApp from "./components/FloatingWhatsApp";
import useReveal from "./useReveal";
import useHashScroll from "./useHashScroll";
import useTheme from "./theme";
import { I18nProvider } from "./i18n/context";

export default function App() {
  useReveal();
  useHashScroll();
  const { theme, toggle } = useTheme();
  return (
    <I18nProvider>
      <Nav theme={theme} onToggleTheme={toggle} />
      <main>
        <Hero />
        <Talento />
        <About />
        <Services />
        <Videos />
        <Projects />
        <TikTokReels />
        <Socials />
        <Contact />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </I18nProvider>
  );
}
