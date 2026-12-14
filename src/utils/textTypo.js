// ═══════════════════════════════════════════════════════
// Kiçik tipoqrafiya köməkçiləri (mətnin özü dəyişmir — yalnız sətir qırılması).
//   nbspSaw("Peyğəmbərin ﷺ həyatı") — ﷺ-dən əvvəlki boşluq NO-BREAK SPACE olur:
//   başlıq sətri ﷺ-dən əvvəl qırılmır (işarə tək sətrin başına düşmür).
// ═══════════════════════════════════════════════════════
export const nbspSaw = (s) => (typeof s === 'string' ? s.replace(/ (?=ﷺ)/g, ' ') : s)
