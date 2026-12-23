"use client";

interface QuantitySelectorProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  min?: number;
  size?: number;
}

export default function QuantitySelector({ value, max, onChange, min = 1, size = 32 }: QuantitySelectorProps) {
  const buttonStyle = (disabled: boolean): React.CSSProperties => ({
    width: size,
    height: size,
    border: 'none',
    borderRadius: '8px',
    background: 'white',
    color: disabled ? '#cbd5e1' : '#db2777',
    fontSize: '16px',
    fontWeight: 700,
    lineHeight: 1,
    cursor: disabled ? 'not-allowed' : 'pointer'
  });

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', background: '#fdf2f8', border: '1px solid #fce7f3', borderRadius: '11px', padding: '3px' }}>
      <button type="button" aria-label="Diminuer la quantité" disabled={value <= min} onClick={() => onChange(value - 1)} style={buttonStyle(value <= min)}>−</button>
      <span aria-live="polite" style={{ minWidth: size + 4, textAlign: 'center', fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>{value}</span>
      <button type="button" aria-label="Augmenter la quantité" disabled={value >= max} onClick={() => onChange(value + 1)} style={buttonStyle(value >= max)}>+</button>
    </div>
  );
}
