import React, { useEffect, useState } from "react";
import { ArrowDown, ChevronLeft, ChevronRight, Compass, Gamepad2, Clapperboard, Music2, Laugh, BookOpen, Lightbulb } from "lucide-react";
import { categoryVisuals, heroSlides } from "./data/visuals";

const categoryIcons = {
  all: Compass,
  gaming: Gamepad2,
  movies: Clapperboard,
  music: Music2,
  humor: Laugh,
  tutorials: BookOpen,
  curiosities: Lightbulb,
};

export function FeatureExperience({ onExplore }) {
  const [active, setActive] = useState(0);
  const slide = heroSlides[active];
  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % heroSlides.length), 7000);
    return () => window.clearInterval(timer);
  }, []);
  return <section className="hero-stage" aria-label="Contenido destacado">
    <div className="hero-backdrop" key={slide.image} style={{ backgroundImage: 'linear-gradient(90deg, rgba(7,10,15,.96) 0%, rgba(7,10,15,.78) 43%, rgba(7,10,15,.2) 100%), linear-gradient(0deg, #0b0d12 0%, transparent 42%), url("' + slide.image + '")' }} />
    <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
    <div className="hero-content" key={active}>
      <div className="eyebrow"><span className="pulse"/> {slide.eyebrow}</div>
      <h1>{slide.title}</h1><p>{slide.subtitle}</p>
      <button className="hero-cta" onClick={() => onExplore(slide.topic)}>{slide.cta}<ChevronRight size={17}/></button>
    </div>
    <div className="hero-bottom">
      <div className="hero-dots">{heroSlides.map((item, index) => <button key={item.topic} aria-label={"Mostrar banner " + (index + 1)} className={active === index ? "active" : ""} onClick={() => setActive(index)} />)}</div>
      <span className="hero-counter">0{active + 1} <i>/</i> 0{heroSlides.length}</span>
      <div className="hero-arrows"><button aria-label="Anterior" onClick={() => setActive((active + heroSlides.length - 1) % heroSlides.length)}><ChevronLeft size={17}/></button><button aria-label="Siguiente" onClick={() => setActive((active + 1) % heroSlides.length)}><ChevronRight size={17}/></button></div>
    </div>
    <button className="scroll-cue" onClick={() => document.querySelector(".discover")?.scrollIntoView({ behavior: "smooth" })}><span>DESLIZA PARA EXPLORAR</span><ArrowDown size={16}/></button>
  </section>;
}

export function CategoryGallery({ categories, activeCategory, onSelect }) {
  return <div className="category-gallery" aria-label="Categorías">
    {categories.map((entry) => {
      const Icon = categoryIcons[entry.id] || Compass;
      const visual = categoryVisuals[entry.id];
      return <button key={entry.id} className={"category-tile " + (activeCategory === entry.id ? "selected" : "")} style={{ backgroundImage: 'linear-gradient(0deg, rgba(5,8,13,.94), rgba(5,8,13,.06)), url("' + visual.image + '")' }} onClick={() => onSelect(entry.id)}>
        <span className="tile-icon"><Icon size={17}/></span><span className="tile-copy"><strong>{entry.label}</strong><small>{visual.note}</small></span><ChevronRight className="tile-arrow" size={17}/>
      </button>;
    })}
  </div>;
}
