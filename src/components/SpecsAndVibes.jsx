import { ChevronDown, ChevronUp, Info, MapPin } from 'lucide-react';

export default function SpecsAndVibes({
  cocktail,
  aboutExpanded,
  onToggleAbout,
  showMethodInfo,
  onToggleMethod,
  animClass,
}) {
  return (
    <div className={`lower-editorial-stack ${animClass}`}>
      {/* ABOUT Slot: clean two-line tasting summary + clear Story expand affordance */}
      <div className="about-slot-wrapper" onClick={(e) => e.stopPropagation()}>
        <button
          id="about-expand-trigger"
          type="button"
          className="about-collapsed-trigger"
          style={{ visibility: aboutExpanded ? 'hidden' : 'visible' }}
          onClick={onToggleAbout}
          aria-expanded={aboutExpanded}
          aria-label={`Read origin story for ${cocktail.name}`}
        >
          <div className="about-trigger-header">
            <div className="about-kicker-group">
              <span className="about-heading">ABOUT</span>
              <span className="about-kicker-dot" aria-hidden="true">·</span>
              <span className="about-origin-inline">{cocktail.origin}</span>
            </div>
            <span className="about-story-cue">
              <span>Story</span>
              <ChevronUp size={12} strokeWidth={2.3} />
            </span>
          </div>
          <p className="about-copy">{cocktail.about}</p>
        </button>

        {aboutExpanded && (
          <div
            className="about-expanded-upward"
            role="region"
            aria-label={`About ${cocktail.name}`}
            onClick={onToggleAbout}
          >
            <div className="about-expanded-header">
              <span className="about-heading">ORIGIN & NOTES</span>
              <div className="about-expanded-meta">
                <span className="origin-pill">
                  <MapPin size={10} />
                  {cocktail.origin}
                </span>
                <ChevronDown size={15} className="about-collapse-icon" />
              </div>
            </div>
            <p className="about-copy expanded">{cocktail.about}</p>
            <p className="about-lore-full">{cocktail.lore}</p>
          </div>
        )}
      </div>

      {/* Bottom Specs + Slim Vibes Anchor */}
      <div className="bottom-specs-block" onClick={(e) => e.stopPropagation()}>
        {showMethodInfo && (
          <div
            className="method-floating-popover"
            role="note"
            onClick={onToggleMethod}
          >
            <div className="method-popover-header">
              <span>{cocktail.specs.method} Technique</span>
              <ChevronDown size={13} />
            </div>
            <p>{cocktail.specs.methodDetail}</p>
          </div>
        )}

        {/* Row 1: Compact Time · Method · ABV Cards */}
        <section className="specs-grid" aria-label="Cocktail specifications">
          <div className="spec-card">
            <span className="spec-label">Time</span>
            <span className="spec-value">{cocktail.specs.time}</span>
          </div>

          <button
            id="method-info-card"
            type="button"
            className={`spec-card interactive ${showMethodInfo ? 'active-spec' : ''}`}
            onClick={onToggleMethod}
            aria-expanded={showMethodInfo}
          >
            <span className="spec-label">Method</span>
            <span className="spec-value">
              {cocktail.specs.method}
              <Info size={12.5} className="spec-info-icon" />
            </span>
          </button>

          <div className="spec-card">
            <span className="spec-label">ABV</span>
            <span className="spec-value">{cocktail.specs.abv}</span>
          </div>
        </section>

        {/* Row 2: Ultra-Thin Vibe Meters */}
        <section className="vibes-slim-row" aria-label="Cocktail vibe profile">
          {cocktail.vibes.map((vibe) => (
            <div key={vibe.label} className="vibe-slim-item">
              <div className="vibe-slim-top">
                <span className="vibe-slim-label">{vibe.label}</span>
              </div>
              <div className="vibe-slim-track" aria-hidden="true">
                <div
                  className="vibe-slim-fill"
                  style={{ width: `${vibe.level}%` }}
                />
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
