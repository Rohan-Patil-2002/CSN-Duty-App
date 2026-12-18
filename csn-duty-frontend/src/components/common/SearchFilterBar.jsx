import { Search } from 'lucide-react';
import './common.css';

export default function SearchFilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  children,
}) {
  return (
    <div className="ui-filter-bar">
      {onSearchChange && (
        <div className="ui-search-input-wrap">
          <Search size={16} className="ui-search-icon" />
          <input
            type="text"
            className="form-control ui-search-input"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
      )}
      {children}
    </div>
  );
}
