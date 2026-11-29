import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * دالة بحث سريعة تعمل في المتصفح لضمان استجابة فورية أقل من 10ms
 */
export function clientSideMemberSearch(searchTerm: string, memberNames: string[]) {
  if (!searchTerm) return [];
  const normalizedSearch = searchTerm.toLowerCase().trim().replace(/أ|إ|آ/g, 'ا');
  return memberNames.filter(name => {
    const normalizedName = name.toLowerCase().replace(/أ|إ|آ/g, 'ا');
    return normalizedName.includes(normalizedSearch);
  }).slice(0, 10);
}
