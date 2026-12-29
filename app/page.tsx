import Link from "next/link";
import Image from "next/image";
import HomeNav from "./home-nav";
import { ArrowUpRight, Phone } from "lucide-react";
import { menu } from "../lib/menu";
import "./home.css";

export const metadata = {
  title: "Chez Lina — Bistrot parisien",
  description:
    "Découvrez la carte de Chez Lina à Paris et réservez votre table du mardi au samedi, midi et soir.",
};

function Booking() {
  return (
    <Link href="/reserver" className="book">
      Réserver une table <ArrowUpRight aria-hidden size={19} />
    </Link>
  );
}

export default function Home() {
  return (
    <main className="lina" id="accueil">
      <header>
        <a href="#accueil" className="brand" aria-label="Chez Lina, accueil">
          <svg
            width="54"
            height="44"
            viewBox="0 0 64 50"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 36C7 5 56 5 57 36M3 36h58l-6 7H9zM32 13V8m-4-1h8M16 29q2-6 8-8" />
          </svg>
          <span>Bistrot parisien</span>
        </a>
        <HomeNav />
        <Booking />
      </header>
      <h1>Chez Lina</h1>
      <p className="hours">Du mardi au samedi, midi et soir</p>
      <div className="opening">
        <Image
          src="/photos/diner.jpg"
          alt="Dîner à la lueur des lampes dans la salle du bistrot"
          fill
          sizes="100vw"
          preload
        />
      </div>
      <div className="intro">
        <p>
          Un bistrot parisien où l’on se retrouve autour d’un steak-frites ou
          d’une part de tarte aux pommes.
        </p>
        <a href="tel:+33199001234">01 99 00 12 34</a>
      </div>
      <section id="carte">
        <h2>La carte</h2>
        <div className="spread">
          <div className="portrait">
            <Image
              src="/photos/veloute-de-courge.jpg"
              alt="Velouté de courge"
              fill
              sizes="(max-width: 720px) 100vw, 42vw"
            />
          </div>
          {menu.map(({ title, dishes }) => (
            <div className="course" key={title}>
              <h3>{title}</h3>
              <ul>
                {dishes.map(({ name, price }) => (
                  <li key={name}>
                    <span>{name}</span>
                    <span>{price} €</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="plates">
          {["steak-frites", "canard", "tarte-aux-pommes"].map((dish, index) => (
            <div key={dish}>
              <Image
                src={`/photos/${dish}.jpg`}
                alt={
                  ["Steak-frites", "Canard tranché", "Tarte aux pommes"][index]
                }
                fill
                sizes={
                  index === 0
                    ? "(max-width: 720px) 100vw, 33vw"
                    : "(max-width: 720px) 50vw, 33vw"
                }
              />
            </div>
          ))}
        </div>
      </section>
      <section id="infos">
        <h2>Infos pratiques</h2>
        <div className="details">
          <div>
            <h3>Horaires</h3>
            <p>Du mardi au samedi</p>
            <p>
              Midi de 12 h à 13 h 30
              <br />
              Soir de 19 h 30 à 21 h
            </p>
            <p>Fermé le dimanche et le lundi</p>
          </div>
          <div>
            <h3>Chez Lina</h3>
            <p>
              12 rue de l’Exemple
              <br />
              75000 Paris
            </p>
            <a href="https://www.google.com/maps/dir/?api=1&destination=12+rue+de+l%27Exemple+75000+Paris">
              Itinéraire <ArrowUpRight aria-hidden size={18} />
            </a>
            <a href="tel:+33199001234">01 99 00 12 34</a>
          </div>
        </div>
      </section>
      <footer>Photos d’illustration</footer>
      <div className="mobileActions">
        <a href="tel:+33199001234">
          <Phone aria-hidden size={18} /> Appeler
        </a>
        <Booking />
      </div>
    </main>
  );
}
