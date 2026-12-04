import Icon from './Icons.jsx';
import { fmtDate } from '../format.js';

/**
 * Native date input wrapped so the field always shows the Arabic day-first
 * format (dd/mm/yyyy) no matter which locale the browser runs in.
 */
export default function DateField({ id, value, onChange, placeholder = 'يوم / شهر / سنة' }) {
  return (
    <div className="date-field">
      <span className={`date-field-text ${value ? '' : 'is-placeholder'}`}>
        {value ? fmtDate(value) : placeholder}
      </span>
      <Icon name="calendar" size={16} />
      <input id={id} type="date" value={value} onChange={onChange} aria-label="التاريخ" />
    </div>
  );
}
