import { useRef, useState } from 'react';
import {
  Check,
  GlassWater,
  Minus,
  Plus,
  RotateCcw,
  Snowflake,
  Sparkles,
  X,
} from 'lucide-react';

function formatAmount(ing, servings, unit) {
  if (ing.amountCount) {
    const count = ing.amountCount * servings;
    const label =
      count === 1 && ing.unitLabel.endsWith('s')
        ? ing.unitLabel.slice(0, -1)
        : count > 1 && !ing.unitLabel.endsWith('s')
          ? `${ing.unitLabel}s`
          : ing.unitLabel;
    return `${count} ${label}`;
  }

  if (unit === 'oz') {
    const oz = ing.amountOz * servings;
    const rounded = Math.round(oz * 4) / 4;
    return `${rounded} oz`;
  }

  const ml = Math.round(ing.amountMl * servings * 10) / 10;
  return `${ml} ml`;
}

export default function RecipeDrawer({
  cocktail,
  servings,
  onChangeServings,
  onClose,
}) {
  const [unit, setUnit] = useState('ml');
  const [completedSteps, setCompletedSteps] = useState({});
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isClosing, setIsClosing] = useState(false);

  const dragStartYRef = useRef(null);

  const triggerSmoothClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 220);
  };

  const toggleStep = (idx) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const maxLiquidMl = Math.max(
    ...cocktail.ingredients.map((i) => i.amountMl || 0),
    1
  );

  const totalSteps = cocktail.steps.length;
  const doneCount = cocktail.steps.reduce(
    (acc, _, idx) => acc + (completedSteps[idx] ? 1 : 0),
    0
  );
  const allDone = doneCount === totalSteps;
  const totalBatchMl = servings * cocktail.specs.servingVolumeMl;

  // Touch / pointer swipe-down gesture on pinned grab handle & drawer header
  const handleSheetDragStart = (e) => {
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleSheetDragMove = (e) => {
    if (dragStartYRef.current === null) return;
    const dy = Math.max(0, e.clientY - dragStartYRef.current);
    setDragOffsetY(dy);
  };

  const handleSheetDragEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 68) {
      triggerSmoothClose();
    } else {
      setDragOffsetY(0);
    }
  };

  return (
    <div
      className={`drawer-backdrop ${isClosing ? 'closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-cocktail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) triggerSmoothClose();
      }}
    >
      <div
        className={`recipe-drawer ${isClosing ? 'closing' : ''}`}
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
      >
        {/* Pinned Non-Scrolling Header + Grab Handle */}
        <div
          className="drawer-drag-zone"
          onPointerDown={handleSheetDragStart}
          onPointerMove={handleSheetDragMove}
          onPointerUp={handleSheetDragEnd}
          onPointerCancel={handleSheetDragEnd}
        >
          <div className="drawer-grab-handle" aria-hidden="true" />

          <div className="drawer-header">
            <div>
              <h2 id="drawer-cocktail-title" className="drawer-title">
                {cocktail.name}
              </h2>
              <p className="drawer-subtitle">
                {cocktail.specs.method} · {cocktail.specs.time} · {totalBatchMl}{' '}
                ml total pour
              </p>
            </div>

            <button
              id="close-recipe-drawer-btn"
              type="button"
              className="icon-circle-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={triggerSmoothClose}
              aria-label="Close recipe drawer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Dedicated Scrollable Recipe Body (never clips under rounded top corners) */}
        <div className="drawer-scroll-body">
          <div className="drawer-vessel-strip" aria-label="Glassware and ice">
            <div className="vessel-chip">
              <GlassWater size={13} className="vessel-icon" />
              <span>{cocktail.specs.glassware}</span>
            </div>
            <span className="vessel-sep" aria-hidden="true">
              ·
            </span>
            <div className="vessel-chip">
              <Snowflake size={13} className="vessel-icon" />
              <span>{cocktail.specs.ice}</span>
            </div>
            <span className="vessel-sep" aria-hidden="true">
              ·
            </span>
            <span className="vessel-abv">{cocktail.specs.abv} ABV</span>
          </div>

          <div className="drawer-controls-bar">
            <div className="drawer-servings-inline">
              <button
                id="drawer-decrease-servings-btn"
                type="button"
                className="wheel-step-btn"
                disabled={servings <= 1}
                onClick={() => onChangeServings(Math.max(1, servings - 1))}
                aria-label="Decrease servings"
              >
                <Minus size={14} />
              </button>
              <span>
                {servings} {servings === 1 ? 'Serving' : 'Servings'}
              </span>
              <button
                id="drawer-increase-servings-btn"
                type="button"
                className="wheel-step-btn"
                disabled={servings >= 12}
                onClick={() => onChangeServings(Math.min(12, servings + 1))}
                aria-label="Increase servings"
              >
                <Plus size={14} />
              </button>
            </div>

            <div
              className="unit-toggle"
              role="group"
              aria-label="Measurement unit"
            >
              <button
                id="unit-ml-btn"
                type="button"
                className={`unit-btn ${unit === 'ml' ? 'active' : ''}`}
                onClick={() => setUnit('ml')}
              >
                ML
              </button>
              <button
                id="unit-oz-btn"
                type="button"
                className={`unit-btn ${unit === 'oz' ? 'active' : ''}`}
                onClick={() => setUnit('oz')}
              >
                OZ
              </button>
            </div>
          </div>

          <h3 className="drawer-section-label">Ingredients & Proportions</h3>
          <ul className="ingredient-list">
            {cocktail.ingredients.map((ing) => {
              const ratioPct = ing.amountMl
                ? Math.max(12, Math.round((ing.amountMl / maxLiquidMl) * 100))
                : 0;
              return (
                <li key={ing.name} className="ingredient-row">
                  <div className="ingredient-row-top">
                    <div>
                      <span className="ingredient-name">{ing.name}</span>
                      {ing.note && (
                        <span className="ingredient-note">{ing.note}</span>
                      )}
                    </div>
                    <span className="ingredient-amount">
                      {formatAmount(ing, servings, unit)}
                    </span>
                  </div>
                  {ratioPct > 0 && (
                    <div className="ingredient-ratio-track" aria-hidden="true">
                      <div
                        className="ingredient-ratio-fill"
                        style={{ width: `${ratioPct}%` }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="drawer-steps-header">
            <h3 className="drawer-section-label">
              Preparation ·{' '}
              {allDone ? 'Ready to serve' : `${doneCount}/${totalSteps} done`}
            </h3>
            {doneCount > 0 && (
              <button
                type="button"
                className="reset-steps-btn"
                onClick={() => setCompletedSteps({})}
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <ol className="step-list">
            {cocktail.steps.map((step, idx) => {
              const done = !!completedSteps[idx];
              return (
                <li key={idx}>
                  <button
                    type="button"
                    className={`step-item ${done ? 'completed' : ''}`}
                    onClick={() => toggleStep(idx)}
                    aria-pressed={done}
                  >
                    <span className="step-badge">
                      {done ? <Check size={13} strokeWidth={2.8} /> : idx + 1}
                    </span>
                    <span className="step-text">{step}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="drawer-riff-card">
            <div className="riff-callout-label">
              <Sparkles size={11} />
              <span>Bartender’s Twist</span>
            </div>
            <p>{cocktail.riff}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
