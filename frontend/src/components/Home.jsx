import React from 'react';
import { Link } from 'react-router-dom';
import './Home.css';
import {
  Shield,
  Heart,
  MessageCircle,
  BookOpen,
  Users,
  Sparkles,
  ArrowRight,
  Star,
  ChevronRight,
} from 'lucide-react';

const FEATURES = [
  {
    icon: MessageCircle,
    title: 'Anonymous Vent Wall',
    desc: 'Express your thoughts freely in a safe, judgment-free space. Share anonymously and feel the weight lift.',
  },
  {
    icon: BookOpen,
    title: 'Personal Journal',
    desc: 'Track your moods and reflect on your journey with guided journaling prompts designed by therapists.',
  },
  {
    icon: Users,
    title: 'Licensed Counselors',
    desc: 'Connect with verified professionals who understand you. Book sessions that fit your schedule.',
  },
  {
    icon: Shield,
    title: 'Complete Privacy',
    desc: 'Your data is encrypted and never shared. We take your privacy as seriously as your mental health.',
  },
  {
    icon: Heart,
    title: 'Wellness Resources',
    desc: 'Access curated articles, exercises, and guided meditations to support your daily wellbeing.',
  },
  {
    icon: Sparkles,
    title: 'Mood Tracking',
    desc: 'Visualize your emotional patterns over time and gain insights that help you grow.',
  },
];

const STEPS = [
  { num: '01', title: 'Create Your Account', desc: 'Sign up in seconds. No judgment, no pressure — just a safe space waiting for you.' },
  { num: '02', title: 'Explore Your Tools', desc: 'Journal, vent anonymously, or browse wellness resources at your own pace.' },
  { num: '03', title: 'Connect & Grow', desc: "Book sessions with counselors or engage with the community when you're ready." },
];

const TESTIMONIALS = [
  {
    text: 'SafeSpace helped me find the courage to talk about my anxiety. The anonymous vent wall was my first step toward healing.',
    author: 'Anonymous User',
    role: 'Student',
    stars: 5,
  },
  {
    text: "The journal feature helped me recognize patterns in my mood I never noticed before. It's like having a therapist in my pocket.",
    author: 'Anonymous User',
    role: 'Working Professional',
    stars: 5,
  },
  {
    text: 'I was skeptical at first, but connecting with a counselor through SafeSpace changed my perspective on mental health.',
    author: 'Anonymous User',
    role: 'Graduate Student',
    stars: 5,
  },
];

const AVATAR_URLS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&q=80',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&q=80',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&q=80',
];

function Home() {
  return (
    <div className="page-landing">
      {/* ─── Hero ─── */}
      <section className="landing-hero">
        <div className="landing-hero__bg">
          <img
            src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=1920&q=80"
            alt="Peaceful meditation at sunset"
            className="landing-cover-img"
            loading="eager"
          />
          <div className="landing-hero__bg-overlay" />
        </div>

        <div className="landing-hero__content landing-container">
          <div className="landing-hero__inner">
            <h1 className="landing-hero__title">
              A safe place to{' '}
              <span className="landing-hero__title-gradient">breathe, reflect</span>{' '}
              & heal
            </h1>

            <p className="landing-hero__subtitle">
              SafeSpace gives you the tools to take care of your mind — journal your thoughts,
              vent anonymously, or connect with licensed counselors. All in one private, supportive platform.
            </p>

            <div className="landing-hero__actions">
              <Link to="/register" className="landing-hero__btn-primary">
                Start Your Journey
                <ArrowRight />
              </Link>
              <a href="#features" className="landing-hero__btn-secondary">
                Learn More
              </a>
            </div>

            <div className="landing-hero__social">
              <div className="landing-hero__avatars">
                {AVATAR_URLS.map((src, i) => (
                  <img key={i} src={src} alt="" className="landing-hero__avatar" loading="lazy" />
                ))}
              </div>
              <div className="landing-hero__ratings">
                <div className="landing-hero__stars">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} fill="#fbbf24" />
                  ))}
                </div>
                <p className="landing-hero__trust-text">Trusted by 2,000+ students</p>
              </div>
            </div>
          </div>
        </div>

        <div className="landing-hero__fade" />
      </section>

      {/* ─── Features ─── */}
      <section id="features" className="landing-features">
        <div className="landing-container">
          <div className="landing-section-header">
            <span className="landing-section-label">Features</span>
            <h2 className="landing-section-title">
              Everything you need to{' '}
              <span className="landing-gradient-text">feel supported</span>
            </h2>
            <p className="landing-features__subtitle">
              Designed with care by mental health advocates. Every feature exists to help you
              on your journey toward wellbeing.
            </p>
          </div>

          <div className="landing-features__grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="landing-features__card">
                <div className="landing-features__card-icon">
                  <f.icon />
                </div>
                <h3 className="landing-features__card-title">{f.title}</h3>
                <p className="landing-features__card-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Showcase Image Band ─── */}
      <section className="landing-showcase">
        <div className="landing-showcase__bg">
          <img
            src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=1920&q=80"
            alt="Peaceful lavender field"
            className="landing-cover-img"
            loading="lazy"
          />
          <div className="landing-showcase__bg-overlay" />
        </div>
        <div className="landing-showcase__content">
          <h2 className="landing-showcase__title">You don't have to face it alone</h2>
          <p className="landing-showcase__text">
            Whether you're dealing with stress, anxiety, loneliness, or just need someone to listen —
            SafeSpace provides a warm, private environment to start healing at your own pace.
          </p>
          <div className="landing-showcase__action">
            <Link to="/register" className="landing-showcase__btn">
              Join SafeSpace Today
              <ChevronRight />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── How It Works ─── */}
      <section id="how-it-works" className="landing-steps">
        <div className="landing-container">
          <div className="landing-section-header">
            <span className="landing-section-label">How it works</span>
            <h2 className="landing-section-title">
              Three simple steps to{' '}
              <span className="landing-gradient-text">feeling better</span>
            </h2>
          </div>

          <div className="landing-steps__grid">
            {STEPS.map((s, i) => (
              <div key={i} className="landing-steps__item">
                <div className="landing-steps__num">{s.num}</div>
                <h3 className="landing-steps__item-title">{s.title}</h3>
                <p className="landing-steps__item-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Testimonials ─── */}
      <section id="testimonials" className="landing-testimonials">
        <div className="landing-container">
          <div className="landing-section-header">
            <span className="landing-section-label">Testimonials</span>
            <h2 className="landing-section-title">Stories from our community</h2>
          </div>

          <div className="landing-testimonials__grid">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="landing-testimonials__card">
                <div className="landing-testimonials__stars">
                  {[...Array(t.stars)].map((_, j) => (
                    <Star key={j} fill="#fbbf24" />
                  ))}
                </div>
                <p className="landing-testimonials__quote">&ldquo;{t.text}&rdquo;</p>
                <div className="landing-testimonials__author">
                  <div className="landing-testimonials__avatar">{t.author.charAt(0)}</div>
                  <div>
                    <p className="landing-testimonials__name">{t.author}</p>
                    <p className="landing-testimonials__role">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Final CTA ─── */}
      <section className="landing-cta">
        <div className="landing-cta__container">
          <div className="landing-cta__card">
            <img
              src="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=80"
              alt="Serene misty forest"
              className="landing-cover-img landing-cta__bg-img"
              loading="lazy"
            />
            <div className="landing-cta__bg-overlay" />
            <div className="landing-cta__content">
              <h2 className="landing-cta__title">Ready to take the first step?</h2>
              <p className="landing-cta__text">
                Join thousands who've already found their safe space. It's free, private, and built just for you.
              </p>
              <div className="landing-cta__actions">
                <Link to="/register" className="landing-cta__btn-primary">
                  Create Free Account
                  <ArrowRight />
                </Link>
                <Link to="/login" className="landing-cta__btn-secondary">Sign In</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer__grid">
            <div className="landing-footer__brand">
              <div className="landing-footer__brand-logo">
                <div className="landing-footer__brand-icon">
                  <Heart fill="white" />
                </div>
                <span className="landing-footer__brand-name">SafeSpace</span>
              </div>
              <p className="landing-footer__brand-desc">
                A safe, supportive platform designed to help students and young adults take care of their mental health.
              </p>
            </div>
            <div>
              <h4 className="landing-footer__col-title">Platform</h4>
              <ul className="landing-footer__col-list">
                <li><Link to="/ventwall" className="landing-footer__col-link">Vent Wall</Link></li>
                <li><Link to="/journal" className="landing-footer__col-link">Journal</Link></li>
                <li><a href="#features" className="landing-footer__col-link">Features</a></li>
              </ul>
            </div>
            <div>
              <h4 className="landing-footer__col-title">Account</h4>
              <ul className="landing-footer__col-list">
                <li><Link to="/login" className="landing-footer__col-link">Log In</Link></li>
                <li><Link to="/register" className="landing-footer__col-link">Register</Link></li>
              </ul>
            </div>
          </div>
          <div className="landing-footer__bottom">
            &copy; {new Date().getFullYear()} SafeSpace. Built with care for mental wellness.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
