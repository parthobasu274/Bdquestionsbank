export const BRAND_CONFIG = {
  // প্ল্যাটফর্মের মূল নাম (লোগো, ওয়াটারমার্ক ও ফুটারে ব্যবহৃত হয়)
  name: 'বিডি কোশ্চেনস ব্যাংক',
  tagline: 'বিসিএস, এনটিআরসিএ, ব্যাংক, এনএসআই ও চাকরি প্রস্তুতি',

  // ভবিষ্যতে ওয়েবসাইটের পূর্ণাঙ্গ লিংক ও ডোমেইন যুক্ত করতে নিচের দুটি মান পরিবর্তন করুন:
  // উদাহরণ: websiteUrl: 'https://bdquestionsbank.com', displayDomain: 'bdquestionsbank.com'
  websiteUrl: '',
  displayDomain: '',

  // চূড়ান্ত লোগো তৈরি হলে এখানে ছবির পাথ (যেমন '/assets/logo.png') বা Data URL বসান।
  // খালি থাকলে ডিফল্ট প্লেসহোল্ডার লোগো স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
  customLogoUrl: '',

  watermarkText: 'বিডি কোশ্চেনস ব্যাংক',
  defaultModelTestTitle: 'মডেল টেস্ট',
} as const;

export function getBrandCreditLine(): string {
  const domain = BRAND_CONFIG.displayDomain.trim() || BRAND_CONFIG.websiteUrl.trim();
  if (domain) {
    return `${BRAND_CONFIG.name} · ${domain}`;
  }
  return BRAND_CONFIG.name;
}
