import "./AboutProfile.css";
import StickerPeel from "./StickerPeel";

export default function About() {
  return <section id="about" className="about-profile" aria-labelledby="about-heading">
    <div className="about-profile__inner">
      <div className="about-profile__copy">
        <p className="about-profile__eyebrow">The person behind the work</p>
        <h2 id="about-heading"><em>Hi, I&apos;m</em>{" "}Emilio.</h2>
        <div className="about-profile__body">
          <p>I&apos;m a designer and developer with a background in computer science. I&apos;m interested in <strong>building experiences</strong> that connect people with technology.</p>
          <p>Currently, I&apos;m exploring UI and UX, researching <strong>haptics and sensory interactions</strong>, and bringing ideas to life through hands-on projects.</p>
          <p>Outside of work, I enjoy reading, board games, music festivals, and keeping up with new film releases. I believe good design starts by engaging with the experiences of others.</p>
        </div>
      </div>
      <figure className="about-profile__portrait">
        <div className="about-profile__frame">
          <img src="/emilio.jpeg" alt="Portrait of Emilio Santamaria" loading="lazy" decoding="async" />
        </div>
        <div className="about-profile__stickers" aria-hidden="true">
          <StickerPeel imageSrc="/ecuador-flag.png" width={130} rotate={10}
            peelBackHoverPct={30} peelBackActivePct={40} shadowIntensity={.5} lightingIntensity={.1}
            className="about-profile__sticker about-profile__sticker--ecuador" />
          <StickerPeel imageSrc="/canada-flag.png" width={130} rotate={-10}
            peelBackHoverPct={30} peelBackActivePct={40} shadowIntensity={.5} lightingIntensity={.1}
            className="about-profile__sticker about-profile__sticker--canada" />
          <StickerPeel imageSrc="/logo-ball.png" width={130} rotate={-10}
            peelBackHoverPct={30} peelBackActivePct={40} shadowIntensity={.5} lightingIntensity={.1}
            className="about-profile__sticker about-profile__sticker--ball" />
        </div>
        <figcaption><span>Emilio Santamaria</span><span>Design + Development</span></figcaption>
      </figure>
    </div>
  </section>;
}
