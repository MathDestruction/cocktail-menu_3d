import { useRef } from 'react';
import {
  Bookmark,
  MoreHorizontal,
  RotateCcw,
  Share,
  Upload,
} from 'lucide-react';

export default function TopBar({
  cocktails,
  activeIndex,
  onSelectIndex,
  onShare,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  savedDrinks,
  hasCustomModel,
  onUploadGlb,
  onResetGlb,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadGlb(file);
      onCloseMenu();
    }
    e.target.value = '';
  };

  const savedList = cocktails
    .map((c, idx) => ({ cocktail: c, idx }))
    .filter(({ cocktail }) => !!savedDrinks[cocktail.id]);

  return (
    <>
      <header className="top-chrome" onClick={(e) => e.stopPropagation()}>
        {/* Curated Brand Mark + Live Menu Index */}
        <div className="top-chrome-group">
          <div className="brand-pill" aria-label={`Vesper menu, drink ${activeIndex + 1} of ${cocktails.length}`}>
            <span className="brand-wordmark">VESPER</span>
            <span className="brand-index-sep" aria-hidden="true">·</span>
            <span className="brand-index">
              0{activeIndex + 1}/0{cocktails.length}
            </span>
          </div>
        </div>

        {/* Accessible, Thumb-Friendly Cocktail Pagination Switcher */}
        <nav className="drink-pagination-bar" aria-label="Cocktail selector">
          {cocktails.map((drink, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={drink.id}
                id={`drink-dot-${drink.id}`}
                type="button"
                className={`pagination-hit-btn ${isActive ? 'active' : ''}`}
                onClick={() => onSelectIndex(idx)}
                aria-label={`View ${drink.name}`}
                aria-current={isActive ? 'true' : undefined}
              >
                <span className="pagination-pill-indicator" />
              </button>
            );
          })}
        </nav>

        <div className="top-chrome-group">
          <button
            id="share-drink-btn"
            type="button"
            className="icon-circle-btn"
            onClick={onShare}
            aria-label="Share cocktail recipe"
          >
            <Share size={16} strokeWidth={2.05} />
          </button>
          <button
            id="more-options-btn"
            type="button"
            className={`icon-circle-btn ${menuOpen ? 'active-btn' : ''}`}
            onClick={onToggleMenu}
            aria-label="My Bar and 3D model options"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={18} strokeWidth={2.1} />
            {savedList.length > 0 && (
              <span className="saved-count-dot" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          className="top-dropdown-menu"
          role="menu"
          onClick={(e) => e.stopPropagation()}
        >
          {savedList.length > 0 && (
            <div className="dropdown-saved-section">
              <div className="dropdown-section-title">
                <Bookmark size={11} fill="currentColor" />
                <span>My Bar ({savedList.length})</span>
              </div>
              {savedList.map(({ cocktail: item, idx }) => (
                <button
                  key={item.id}
                  type="button"
                  className={`dropdown-item saved-jump ${
                    idx === activeIndex ? 'current' : ''
                  }`}
                  onClick={() => {
                    onSelectIndex(idx);
                    onCloseMenu();
                  }}
                >
                  <span>{item.name}</span>
                  <span className="dropdown-saved-meta">{item.specs.abv}</span>
                </button>
              ))}
            </div>
          )}

          <button
            id="upload-custom-glb-btn"
            type="button"
            className="dropdown-item"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            <span>Preview custom Blender .glb</span>
          </button>

          {hasCustomModel && (
            <button
              id="reset-procedural-model-btn"
              type="button"
              className="dropdown-item"
              onClick={() => {
                onResetGlb();
                onCloseMenu();
              }}
            >
              <RotateCcw size={15} />
              <span>Restore procedural 3D glass</span>
            </button>
          )}

          <p className="dropdown-hint">
            Swipe or use stage arrows to browse drinks. Drop <code>.glb</code>{' '}
            models into <code>public/models/</code>.
          </p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </>
  );
}
