import { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, Sparkles } from 'lucide-react';
import { COCKTAILS } from './data/cocktails';
import TopBar from './components/TopBar';
import CocktailStage3D from './components/CocktailStage3D';
import ServingWheel from './components/ServingWheel';
import SpecsAndVibes from './components/SpecsAndVibes';
import RecipeDrawer from './components/RecipeDrawer';

function getHeroIngredientParts(cocktail, servings) {
  const shortMap = {
    'London Dry Gin': 'Gin',
    Campari: 'Campari',
    'Sweet Vermouth': 'Sweet vermouth',
    'Crisp Vodka': 'Vodka',
    'Freshly Pulled Espresso': 'Espresso',
    'Coffee Liqueur': 'Coffee liqueur',
    'Cuban-Style White Rum': 'White rum',
    'Fresh Lime Juice': 'Lime',
    'Fresh Spearmint Leaves': 'Mint',
    'Chilled Club Soda': 'Soda',
  };

  return cocktail.ingredients
    .filter((ing) => shortMap[ing.name])
    .slice(0, 4)
    .map((ing) => {
      const label = shortMap[ing.name];
      if (ing.amountMl) {
        const ml = Math.round(ing.amountMl * servings * 10) / 10;
        return { vol: `${ml}ml`, label };
      }
      return { vol: null, label };
    });
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('next');
  const [animTick, setAnimTick] = useState(0);
  const [servingsByDrink, setServingsByDrink] = useState({});
  const [savedDrinks, setSavedDrinks] = useState({});
  // Unified overlay state: null | 'tag' | 'riff' | 'about' | 'method' | 'menu'
  const [activeOverlay, setActiveOverlay] = useState(null);
  const [activeTag, setActiveTag] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customModels, setCustomModels] = useState({});
  const [toastMessage, setToastMessage] = useState(null);

  const swipeStartRef = useRef(null);
  const toastTimerRef = useRef(null);

  const totalDrinks = COCKTAILS.length;
  const cocktail = COCKTAILS[activeIndex];
  const prevCocktail = COCKTAILS[(activeIndex - 1 + totalDrinks) % totalDrinks];
  const nextCocktail = COCKTAILS[(activeIndex + 1) % totalDrinks];
  const servings = servingsByDrink[cocktail.id] ?? 1;

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  // Apply nuanced per-cocktail CSS custom properties & browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    Object.entries(cocktail.theme).forEach(([key, value]) => {
      if (key.startsWith('--')) {
        root.style.setProperty(key, value);
      }
    });

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', cocktail.theme['--studio-wall-dark']);
    }
  }, [cocktail]);

  const switchToIndex = useCallback(
    (nextIdx, dir = 'next') => {
      const wrapped = ((nextIdx % totalDrinks) + totalDrinks) % totalDrinks;
      if (wrapped === activeIndex) return;
      setSlideDirection(dir);
      setActiveIndex(wrapped);
      setAnimTick((t) => t + 1);
      setActiveOverlay(null);
      setActiveTag(null);
    },
    [activeIndex, totalDrinks]
  );

  const handleNextDrink = useCallback(() => {
    switchToIndex(activeIndex + 1, 'next');
  }, [activeIndex, switchToIndex]);

  const handlePrevDrink = useCallback(() => {
    switchToIndex(activeIndex - 1, 'prev');
  }, [activeIndex, switchToIndex]);

  // Keyboard navigation & Escape dismissal
  useEffect(() => {
    const onKeyDown = (e) => {
      if (drawerOpen) {
        if (e.key === 'Escape') setDrawerOpen(false);
        return;
      }
      if (e.key === 'Escape' && activeOverlay) {
        setActiveOverlay(null);
        setActiveTag(null);
        return;
      }
      if (e.target?.getAttribute?.('role') === 'slider') return;
      if (e.key === 'ArrowRight') handleNextDrink();
      if (e.key === 'ArrowLeft') handlePrevDrink();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, activeOverlay, handleNextDrink, handlePrevDrink]);

  // Horizontal swipe gesture across the cocktail UI body
  const handleSwipeStart = (clientX, clientY) => {
    swipeStartRef.current = { x: clientX, y: clientY };
  };

  const handleSwipeEnd = (clientX, clientY) => {
    if (!swipeStartRef.current) return;
    const dx = clientX - swipeStartRef.current.x;
    const dy = clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) {
        handleNextDrink();
      } else {
        handlePrevDrink();
      }
    }
  };

  const handleChangeServings = (nextOrUpdater) => {
    setServingsByDrink((prev) => {
      const current = prev[cocktail.id] ?? 1;
      const resolved =
        typeof nextOrUpdater === 'function'
          ? nextOrUpdater(current)
          : nextOrUpdater;
      if (resolved !== current) {
        navigator.vibrate?.(6);
      }
      return {
        ...prev,
        [cocktail.id]: resolved,
      };
    });
  };

  const handleToggleSave = (e) => {
    e.stopPropagation();
    const nextSaved = !savedDrinks[cocktail.id];
    setSavedDrinks((prev) => ({
      ...prev,
      [cocktail.id]: nextSaved,
    }));
    showToast(
      nextSaved
        ? `${cocktail.name} saved to My Bar`
        : `Removed ${cocktail.name} from My Bar`
    );
  };

  const handleShare = async () => {
    setActiveOverlay(null);
    const shareSummary = `${cocktail.name} (${cocktail.shortIngredients}) — ${cocktail.about}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${cocktail.name} — VESPER`,
          text: shareSummary,
          url: window.location.href,
        });
        return;
      } catch {
        // User cancelled or share unavailable
      }
    }
    try {
      await navigator.clipboard.writeText(shareSummary);
      showToast('Cocktail spec copied to clipboard');
    } catch {
      showToast(`${cocktail.name} · ${cocktail.specs.abv}`);
    }
  };

  const handleUploadGlb = (file) => {
    const objectUrl = URL.createObjectURL(file);
    setCustomModels((prev) => {
      if (prev[cocktail.id]) {
        URL.revokeObjectURL(prev[cocktail.id]);
      }
      return {
        ...prev,
        [cocktail.id]: objectUrl,
      };
    });
    showToast(`Loaded ${file.name} on ${cocktail.name}`);
  };

  const handleResetGlb = () => {
    setCustomModels((prev) => {
      if (prev[cocktail.id]) {
        URL.revokeObjectURL(prev[cocktail.id]);
      }
      const next = { ...prev };
      delete next[cocktail.id];
      return next;
    });
    showToast('Restored procedural 3D glass');
  };

  const dismissOverlays = () => {
    if (activeOverlay) {
      setActiveOverlay(null);
      setActiveTag(null);
    }
  };

  const isSaved = !!savedDrinks[cocktail.id];
  const animClass =
    animTick === 0
      ? ''
      : slideDirection === 'next'
        ? 'animating-next'
        : 'animating-prev';

  const scaledIngredients = getHeroIngredientParts(cocktail, servings);

  return (
    <div className="app-outer-stage">
      <main className="phone-viewport" onClick={dismissOverlays}>
        <TopBar
          cocktails={COCKTAILS}
          activeIndex={activeIndex}
          onSelectIndex={(idx) =>
            switchToIndex(idx, idx > activeIndex ? 'next' : 'prev')
          }
          onShare={handleShare}
          menuOpen={activeOverlay === 'menu'}
          onToggleMenu={() => {
            setActiveTag(null);
            setActiveOverlay((prev) => (prev === 'menu' ? null : 'menu'));
          }}
          onCloseMenu={() => setActiveOverlay(null)}
          savedDrinks={savedDrinks}
          hasCustomModel={!!customModels[cocktail.id]}
          onUploadGlb={handleUploadGlb}
          onResetGlb={handleResetGlb}
        />

        <CocktailStage3D
          cocktail={cocktail}
          customModelUrl={customModels[cocktail.id]}
          slideDirection={slideDirection}
          paused={drawerOpen}
          onPrevDrink={handlePrevDrink}
          onNextDrink={handleNextDrink}
          prevDrinkName={prevCocktail.name}
          nextDrinkName={nextCocktail.name}
        />

        <div
          className="cocktail-body"
          onTouchStart={(e) => {
            const t = e.changedTouches[0];
            if (t) handleSwipeStart(t.clientX, t.clientY);
          }}
          onTouchEnd={(e) => {
            const t = e.changedTouches[0];
            if (t) handleSwipeEnd(t.clientX, t.clientY);
          }}
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse') {
              handleSwipeStart(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'mouse') {
              handleSwipeEnd(e.clientX, e.clientY);
            }
          }}
        >
          {/* Top Identity & Actions Stack */}
          <div className="upper-ui-stack">
            <div
              key={`id-${cocktail.id}`}
              className={`identity-block ${animClass}`}
            >
              <div
                className="tag-row"
                role="group"
                aria-label="Tasting profile notes"
                onClick={(e) => e.stopPropagation()}
              >
                {cocktail.tags.map((tag) => {
                  const isTagOpen =
                    activeOverlay === 'tag' && activeTag === tag;
                  return (
                    <button
                      key={tag}
                      id={`tag-${cocktail.id}-${tag.toLowerCase()}`}
                      type="button"
                      className={`filter-tag ${isTagOpen ? 'active' : ''}`}
                      aria-expanded={isTagOpen}
                      onClick={() => {
                        if (isTagOpen) {
                          setActiveOverlay(null);
                          setActiveTag(null);
                        } else {
                          setActiveTag(tag);
                          setActiveOverlay('tag');
                        }
                      }}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              {activeOverlay === 'tag' &&
                activeTag &&
                cocktail.tagNotes?.[activeTag] && (
                  <div
                    className="tag-note-popover"
                    role="status"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveOverlay(null);
                      setActiveTag(null);
                    }}
                  >
                    <span>
                      <strong>{activeTag}:</strong> {cocktail.tagNotes[activeTag]}
                    </span>
                  </div>
                )}

              <h1 className="cocktail-title">{cocktail.name}</h1>

              {/* Live-Scaled Key Spirit Proportions */}
              <p className="ingredients-subtext" aria-label="Key ingredients">
                {scaledIngredients.map((item, i) => (
                  <span key={item.label} className="ing-inline-part">
                    {i > 0 && (
                      <span className="ing-inline-dot" aria-hidden="true">
                        ·
                      </span>
                    )}
                    {item.vol && (
                      <>
                        <span className="ing-inline-vol">{item.vol}</span>{' '}
                      </>
                    )}
                    <span>{item.label}</span>
                  </span>
                ))}
              </p>
            </div>

            {/* Primary Action Cluster: (Bookmark) [Start making it] (✦ Riff) */}
            <div
              className="action-cluster-wrap"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="action-cluster">
                <button
                  id="save-to-bar-btn"
                  type="button"
                  className={`action-round-btn ${isSaved ? 'saved' : ''}`}
                  onClick={handleToggleSave}
                  aria-pressed={isSaved}
                  aria-label={
                    isSaved ? 'Saved to My Bar' : 'Bookmark cocktail to My Bar'
                  }
                  title={isSaved ? 'Saved in My Bar' : 'Save to My Bar'}
                >
                  <Bookmark
                    size={17}
                    strokeWidth={2.05}
                    fill={isSaved ? 'currentColor' : 'none'}
                  />
                </button>

                <button
                  id="start-making-btn"
                  type="button"
                  className="primary-cta-pill"
                  onClick={() => {
                    setActiveOverlay(null);
                    setDrawerOpen(true);
                  }}
                >
                  Start making it
                </button>

                <button
                  id="bartender-riff-btn"
                  type="button"
                  className={`action-round-btn ${
                    activeOverlay === 'riff' ? 'active-riff' : ''
                  }`}
                  onClick={() => {
                    setActiveTag(null);
                    setActiveOverlay((prev) =>
                      prev === 'riff' ? null : 'riff'
                    );
                  }}
                  aria-expanded={activeOverlay === 'riff'}
                  aria-label="Show Bartender's Twist variation"
                  title="Bartender's Twist"
                >
                  <Sparkles size={17} strokeWidth={2.0} />
                </button>
              </div>

              {activeOverlay === 'riff' && (
                <div
                  className="riff-floating-popover"
                  role="region"
                  aria-label="Bartender's Twist"
                  onClick={() => setActiveOverlay(null)}
                >
                  <div className="riff-callout-label">
                    <Sparkles size={11} />
                    <span>Bartender’s Twist</span>
                  </div>
                  <p>{cocktail.riff}</p>
                </div>
              )}
            </div>

            {/* Curved Thumb-Natural Serving Ruler */}
            <ServingWheel
              servings={servings}
              onChangeServings={handleChangeServings}
              servingVolumeMl={cocktail.specs.servingVolumeMl}
              receded={activeOverlay === 'about' || activeOverlay === 'riff'}
            />
          </div>

          {/* Expandable ABOUT + Compact Specs + Ultra-Slim Vibes */}
          <SpecsAndVibes
            key={`specs-${cocktail.id}`}
            cocktail={cocktail}
            animClass={animClass}
            aboutExpanded={activeOverlay === 'about'}
            onToggleAbout={() => {
              setActiveTag(null);
              setActiveOverlay((prev) => (prev === 'about' ? null : 'about'));
            }}
            showMethodInfo={activeOverlay === 'method'}
            onToggleMethod={() => {
              setActiveTag(null);
              setActiveOverlay((prev) => (prev === 'method' ? null : 'method'));
            }}
          />
        </div>

        {/* Slide-Up Recipe Drawer */}
        {drawerOpen && (
          <RecipeDrawer
            cocktail={cocktail}
            servings={servings}
            onChangeServings={handleChangeServings}
            onClose={() => setDrawerOpen(false)}
          />
        )}

        {toastMessage && (
          <div className="toast-pill" role="status" aria-live="polite">
            {toastMessage}
          </div>
        )}
      </main>

      <div className="desktop-ambient-caption" aria-hidden="true">
        <span>← → Browse signature menu</span>
        <span>·</span>
        <span>Drag crystal glass to inspect 360°</span>
      </div>
    </div>
  );
}
