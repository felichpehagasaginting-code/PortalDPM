'use client';

function isValidHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export function DocumentUrlField({
  id,
  label,
  value,
  onChange,
  required = false,
  placeholder = 'https://drive.google.com/...',
  helperText = 'Unggah ke Google Drive resmi DPM, atur akses "Siapa saja yang memiliki link dapat melihat", lalu tempel tautannya.',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  required?: boolean;
  placeholder?: string;
  helperText?: string;
}) {
  const valid = isValidHttpsUrl(value);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.88rem] font-medium">
        {label}
      </label>
      <div className="flex flex-wrap items-stretch gap-2">
        <input
          id={id}
          type="url"
          required={required}
          placeholder={placeholder}
          className="field-input min-w-0 flex-1"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {valid && (
          <a
            href={value.trim()}
            target="_blank"
            rel="noreferrer"
            className="btn btn-s shrink-0 whitespace-nowrap"
          >
            Uji buka
          </a>
        )}
      </div>
      {helperText && <p className="mt-1 text-[0.8rem] text-[var(--redam)]">{helperText}</p>}
    </div>
  );
}
