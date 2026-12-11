import { ExamTag, SubjectNode } from '../types/questionBank';

export const EXAM_TAG_LABELS: Record<ExamTag, string> = {
  BCS: 'বিসিএস (BCS)',
  NTRCA: 'এনটিআরসিএ (শিক্ষক নিবন্ধন)',
  Bank: 'ব্যাংক নিয়োগ',
  NSI: 'এনএসআই (NSI)',
  Ministry: 'মন্ত্রণালয় ও অধিদপ্তর',
  Primary: 'প্রাথমিক সহকারী শিক্ষক',
  BJS: 'বিজেএস (সহকারী জজ)',
  University: 'বিশ্ববিদ্যালয় ভর্তি',
  Other: 'অন্যান্য নিয়োগ',
};

export const MASTER_SYLLABUS: SubjectNode[] = [
  {
    id: 'bangla',
    name: 'বাংলা ভাষা ও সাহিত্য',
    shortName: 'বাংলা',
    marks: '৩৫',
    sourceRef: 'এনসিটিবি বাংলা ভাষার ব্যাকরণ ও প্রিসেপ্টর্স বিসিএস প্রশ্নব্যাংক',
    chapters: [
      {
        id: 'bn_ch_01',
        chapterNumber: 'পরিচ্ছেদ ০১',
        name: 'বাংলা ভাষা ও ব্যাকরণ',
        topics: [
          { id: 'bn_t_01_01', name: 'ভাষা, বাংলা ভাষা ও ব্যাকরণের আলোচ্য বিষয়', keywords: ['ভাষা', 'ব্যাকরণ', 'সুকুমার সেন', 'ভাষার ইতিবৃত্ত'] },
          { id: 'bn_t_01_02', name: 'বাংলা ব্যাকরণের ইতিহাস ও ব্যাকরণগ্রন্থ', keywords: ['মানোএল', 'হ্যালহেড', 'রামমোহন', 'গৌড়ীয় ব্যাকরণ', 'সর্বপ্রথম বাংলা'] },
          { id: 'bn_t_01_03', name: 'সাধু ও চলিত রীতি এবং আঞ্চলিক রূপ', keywords: ['সাধু', 'চলিত', 'আঞ্চলিক'] },
        ],
      },
      {
        id: 'bn_ch_02',
        chapterNumber: 'পরিচ্ছেদ ০২',
        name: 'ধ্বনি ও বর্ণ (ধ্বনিতত্ত্ব)',
        topics: [
          { id: 'bn_t_02_01', name: 'ধ্বনি, বর্ণ ও বাংলা বর্ণমালা', keywords: ['ধ্বনি', 'বর্ণ', 'বাগযন্ত্র', 'বাগ্‌ধ্বনি', 'ধ্বনিবিজ্ঞান'] },
          { id: 'bn_t_02_02', name: 'স্বরধ্বনি, জিহ্বার অবস্থান ও ঠোঁটের উন্মুক্তি', keywords: ['স্বরধ্বনি', 'জিহ্বা', 'উচ্চ অবস্থান', 'সম্মুখ', 'পশ্চাৎ', 'সংবৃত', 'বিবৃত'] },
          { id: 'bn_t_02_03', name: 'যৌগিক স্বরধ্বনি ও স্বরজ্ঞাপক বর্ণ', keywords: ['যৌগিক স্বর', 'দ্বিস্বর', 'ঐ', 'ঔ'] },
          { id: 'bn_t_02_04', name: 'ব্যঞ্জনধ্বনি, উচ্চারণস্থান ও ধ্বনি পরিবর্তন', keywords: ['ব্যঞ্জনধ্বনি', 'ঘোষ', 'অঘোষ', 'অল্পপ্রাণ', 'মহাপ্রাণ', 'অপিনিহিতি', 'অভিশ্রুতি'] },
          { id: 'bn_t_02_05', name: 'ণ-ত্ব ও ষ-ত্ব বিধান', keywords: ['ণ-ত্ব', 'ষ-ত্ব'] },
        ],
      },
      {
        id: 'bn_ch_03',
        chapterNumber: 'পরিচ্ছেদ ০৩',
        name: 'অক্ষর, মাত্রা ও ধ্বনিবিভাগ',
        topics: [
          { id: 'bn_t_03_01', name: 'মুক্তাক্ষর (স্বরান্ত অক্ষর) ও বদ্ধাক্ষর (ব্যঞ্জনান্ত অক্ষর)', keywords: ['অক্ষর', 'স্বরান্ত', 'মুক্তাক্ষর', 'বদ্ধাক্ষর'] },
        ],
      },
      {
        id: 'bn_ch_04',
        chapterNumber: 'পরিচ্ছেদ ০৪',
        name: 'সন্ধি',
        topics: [
          { id: 'bn_t_04_01', name: 'স্বরসন্ধি ও ব্যঞ্জনসন্ধি', keywords: ['স্বরসন্ধি', 'ব্যঞ্জনসন্ধি', 'সন্ধিবিচ্ছেদ'] },
          { id: 'bn_t_04_02', name: 'বিসর্গ সন্ধি ও নিপাতনে সিদ্ধ সন্ধি', keywords: ['বিসর্গ', 'শিরশ্ছেদ', 'শিরঃ + ছেদ', 'নিপাতনে'] },
        ],
      },
      {
        id: 'bn_ch_05',
        chapterNumber: 'পরিচ্ছেদ ০৫',
        name: 'শব্দ-ভাণ্ডার ও শব্দের শ্রেণিবিভাগ',
        topics: [
          { id: 'bn_t_05_01', name: 'উৎসগত শ্রেণিবিভাগ (তৎসম, তদ্ভব, দেশি, বিদেশি)', keywords: ['তৎসম', 'তদ্ভব', 'দেশি', 'বিদেশি', 'অনার্য', 'কলমোস', 'গ্রিক', 'আরবি', 'ফারসি'] },
          { id: 'bn_t_05_02', name: 'গঠন ও অর্থগত শ্রেণিবিভাগ (যৌগিক, রূঢ়ি ও যোগরূঢ় শব্দ)', keywords: ['যোগরূঢ়', 'রূঢ়ি', 'যৌগিক শব্দ', 'শাখামৃগ', 'পঙ্কজ'] },
        ],
      },
      {
        id: 'bn_ch_06',
        chapterNumber: 'পরিচ্ছেদ ০৬',
        name: 'উপসর্গ',
        topics: [
          { id: 'bn_t_06_01', name: 'বাংলা, তৎসম ও বিদেশি উপসর্গ', keywords: ['উপসর্গ', 'বিদ্রোহী', 'বকলম'] },
        ],
      },
      {
        id: 'bn_ch_07',
        chapterNumber: 'পরিচ্ছেদ ০৭',
        name: 'প্রকৃতি ও প্রত্যয়',
        topics: [
          { id: 'bn_t_07_01', name: 'কৃৎ-প্রত্যয় ও তদ্ধিত প্রত্যয়', keywords: ['প্রত্যয়', 'কৃৎ', 'তদ্ধিত', 'ঐকিক', 'তামসিক'] },
        ],
      },
      {
        id: 'bn_ch_08',
        chapterNumber: 'পরিচ্ছেদ ০৮',
        name: 'সমাস',
        topics: [
          { id: 'bn_t_08_01', name: 'দ্বন্দ্ব, কর্মধারয়, দ্বিগু ও অব্যয়ীভাব সমাস', keywords: ['দ্বন্দ্ব', 'কর্মধারয়', 'দ্বিগু', 'অব্যয়ীভাব'] },
          { id: 'bn_t_08_02', name: 'তৎপুরুষ (উপপদ তৎপুরুষ) ও বহুব্রীহি সমাস', keywords: ['তৎপুরুষ', 'উপপদ', 'নীলকর', 'বহুব্রীহি', 'সমাস'] },
        ],
      },
      {
        id: 'bn_ch_09',
        chapterNumber: 'পরিচ্ছেদ ০৯',
        name: 'পদ-প্রকরণ, বচন, লিঙ্গ ও কারক-বিভক্তি',
        topics: [
          { id: 'bn_t_09_01', name: 'বিশেষ্য, সর্বনাম, বিশেষণ ও ক্রিয়াপদ', keywords: ['বিশেষ্য', 'সর্বনাম', 'বিশেষণ', 'ক্রিয়াপদ'] },
          { id: 'bn_t_09_02', name: 'অব্যয় পদ (অনন্বয়ী, অনুকার ও অনুসর্গ অব্যয়)', keywords: ['অব্যয়', 'অনন্বয়ী', 'অনুকার', 'অনুসর্গ', 'পদাশ্রিত'] },
          { id: 'bn_t_09_03', name: 'কারক ও শব্দ-বিভক্তি', keywords: ['কারক', 'বিভক্তি', 'সরোবরে', 'শূন্য বিভক্তি'] },
          { id: 'bn_t_09_04', name: 'পুরুষ, বচন, লিঙ্গ ও পদাশ্রিত নির্দেশক', keywords: ['বচন', 'লিঙ্গ', 'পুরুষ', 'নির্দেশক'] },
        ],
      },
      {
        id: 'bn_ch_10',
        chapterNumber: 'পরিচ্ছেদ ১০',
        name: 'বাক্য-প্রকরণ, বাচ্য ও উক্তি',
        topics: [
          { id: 'bn_t_10_01', name: 'বাক্যের গুণ ও গঠন (সরল, জটিল, যৌগিক)', keywords: ['বাক্য', 'সরল', 'জটিল', 'যৌগিক'] },
          { id: 'bn_t_10_02', name: 'বাচ্য, উক্তি ও যতিচিহ্ন', keywords: ['বাচ্য', 'উক্তি', 'যতিচিহ্ন'] },
        ],
      },
      {
        id: 'bn_ch_11',
        chapterNumber: 'পরিচ্ছেদ ১১',
        name: 'বাংলা বানান, শুদ্ধি, পরিভাষা ও শব্দার্থ',
        topics: [
          { id: 'bn_t_11_01', name: 'বাংলা একাডেমি প্রমিত বাংলা বানানের নিয়ম ও শুদ্ধ বানান', keywords: ['বানান', 'প্রমিত', 'শুদ্ধ', 'বাংলা একাডেমি', 'মুলো', 'মূলা', 'সমীচীন'] },
          { id: 'bn_t_11_02', name: 'প্রয়োগ-অপপ্রয়োগ ও বাক্য শুদ্ধি', keywords: ['অপপ্রয়োগ', 'বাক্য শুদ্ধি'] },
          { id: 'bn_t_11_03', name: 'সমার্থক ও বিপরীতার্থক শব্দ', keywords: ['সমার্থক', 'বিপরীত', 'নদী', 'তটিনী', 'বঙ্কিম', 'ঋজু', 'তাম্বুলিক'] },
          { id: 'bn_t_11_04', name: 'পারিভাষিক শব্দ, এক কথায় প্রকাশ ও বাগধারা', keywords: ['পরিভাষা', 'Pedagogy', 'শিক্ষাতত্ত্ব', 'বাগধারা', 'এক কথায়'] },
        ],
      },
      {
        id: 'bn_ch_12',
        chapterNumber: 'সাহিত্য ০১',
        name: 'বাংলা সাহিত্যের প্রাচীন ও মধ্যযুগ',
        topics: [
          { id: 'bn_t_12_01', name: 'চর্যাপদ ও অন্ধকার যুগ', keywords: ['চর্যাপদ', 'সহজযানী', 'কাহ্নপা', 'শূন্যপুরাণ', 'রামাই পণ্ডিত'] },
          { id: 'bn_t_12_02', name: 'শ্রীকৃষ্ণকীর্তন, বৈষ্ণব পদাবলি ও মঙ্গলকাব্য', keywords: ['শ্রীকৃষ্ণকীর্তন', 'কাঁকিল্যা', 'বড়ু চণ্ডীদাস', 'মঙ্গলকাব্য', 'বৈষ্ণব'] },
          { id: 'bn_t_12_03', name: 'রোমান্টিক প্রণয়োপাখ্যান ও আরাকান রাজসভা', keywords: ['আলাওল', 'আবদুল হাকিম', 'নূরনামা', 'বঙ্গবাণী', 'পদ্মাবতী', 'সপ্তদশ'] },
          { id: 'bn_t_12_04', name: 'লোকসাহিত্য, বাউল গান ও মৈমনসিংহ গীতিকা', keywords: ['বাউল গান', 'UNESCO', 'Heritage of Humanity', 'লোকসাহিত্য'] },
        ],
      },
      {
        id: 'bn_ch_13',
        chapterNumber: 'সাহিত্য ০২',
        name: 'বাংলা সাহিত্যের আধুনিক যুগ (১৮০০–বর্তমান)',
        topics: [
          { id: 'bn_t_13_01', name: 'ফোর্ট উইলিয়াম কলেজ ও উনিশ শতকের গদ্য', keywords: ['ফোর্ট উইলিয়াম', 'চণ্ডীচরণ মুন্সী', 'বিদ্যাসাগর', 'রত্নপরীক্ষা', 'রামমোহন'] },
          { id: 'bn_t_13_02', name: 'বঙ্কিমচন্দ্র, মধুসূদন ও দীনবন্ধু মিত্র', keywords: ['বঙ্কিমচন্দ্র', 'ভীষ্মদেব', 'কমলাকান্ত', 'নীলদর্পণ', 'মাইকেল মধুসূদন', 'স্বর্ণকুমারী'] },
          { id: 'bn_t_13_03', name: 'রবীন্দ্রনাথ ঠাকুর ও কাজী নজরুল ইসলাম', keywords: ['রবীন্দ্রনাথ', 'রক্তকরবী', 'রঞ্জন', 'নজরুল', 'ও মন রমজানের', 'ধূমকেতু'] },
          { id: 'bn_t_13_04', name: 'প্রবন্ধ, সাময়িকপত্র ও ভাষাতাত্ত্বিক সাহিত্য', keywords: ['হরপ্রসাদ শাস্ত্রী', 'তৈল', 'আবুল ফজল', 'একুশ মানে', 'শনিবারের চিঠি'] },
          { id: 'bn_t_13_05', name: 'আধুনিক কবিতা, উপন্যাস, গল্প ও নাটক', keywords: ['বিষ্ণু দে', 'কোমল গান্ধার', 'শামসুর রাহমান', 'সেলিম আল দীন', 'দ্বৈতাদ্বৈতবাদ', 'আবুল হাসান', 'পৃথক পালঙ্ক', 'শহীদুল জহির', 'ম্যাজিক রিয়েলিজম'] },
        ],
      },
    ],
  },
  {
    id: 'english',
    name: 'English Language & Literature',
    shortName: 'ইংরেজি',
    marks: '৩৫',
    sourceRef: 'Master (Md. Jahangir Alam) — ৫৯টি টপিক ও প্রিসেপ্টর্স বিসিএস প্রশ্নব্যাংক',
    chapters: [
      {
        id: 'en_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'Parts of Speech ও Noun–Pronoun–Adjective–Verb',
        topics: [
          { id: 'en_t_01_01', name: '1. Parts of Speech (মৌলিক ধারণা ও শ্রেণিবিভাগ)', keywords: ['parts of speech', 'man of parts', 'word class'] },
          { id: 'en_t_01_02', name: '2. Noun (Proper, Common, Collective, Material, Abstract, Determiners)', keywords: ['noun', 'abstract', 'material', 'collective', 'proper', 'common', 'kindness', 'mutton', 'chemistry'] },
          { id: 'en_t_01_03', name: '3. Number ও 4. Gender', keywords: ['number', 'singular', 'plural', 'gender'] },
          { id: 'en_t_01_04', name: '5. Pronoun', keywords: ['pronoun', 'relative', 'reflexive'] },
          { id: 'en_t_01_05', name: '6. Verb (Kinds, Gerund, Participle, Conjugation, Confusing Verbs)', keywords: ['verb', 'gerund', 'participle', 'past participle', 'withhold', 'underlie', 'rise', 'raise', 'rouse', 'arise', 'shut', 'put', 'spread', 'split', 'spit', 'telecast', 'singe', 'avoid'] },
          { id: 'en_t_01_06', name: '7. Adjective ও 8. Articles', keywords: ['adjective', 'qualifies', 'articles'] },
          { id: 'en_t_01_07', name: '9. Degree of Comparison', keywords: ['degree', 'positive', 'comparative', 'superlative', 'uppermost', 'extreme', 'unique', 'hugest', 'better player'] },
          { id: 'en_t_01_08', name: '10. Adverb, 11. Conjunction & Linkers, 12. Interjection', keywords: ['adverb', 'conjunction', 'linkers', 'interjection'] },
        ],
      },
      {
        id: 'en_ch_02',
        chapterNumber: 'অধ্যায় ০২',
        name: 'Word Identification, Interchange & Formation',
        topics: [
          { id: 'en_t_02_01', name: '13. Identification of Parts of Speech', keywords: ['like', 'following', 'underlined word'] },
          { id: 'en_t_02_02', name: '14. Interchange of Parts of Speech ও 15. Derivatives', keywords: ['interchange', 'derivatives', 'laud', 'lauded'] },
          { id: 'en_t_02_03', name: '16. Latin Adjectives ও 17. Suffix, Prefix & Affix', keywords: ['latin', 'suffix', 'prefix', 'affix'] },
          { id: 'en_t_02_04', name: '18. Position of Parts of Speech ও 19. Same Word as Different Parts of Speech', keywords: ['used as a verb', 'sugar', 'sand', 'same word'] },
        ],
      },
      {
        id: 'en_ch_03',
        chapterNumber: 'অধ্যায় ০৩',
        name: 'Preposition ও Group Verbs / Phrasal Verbs',
        topics: [
          { id: 'en_t_03_01', name: '20. Preposition ও 21. Appropriate Prepositions', keywords: ['preposition', 'appropriate preposition', 'following the incident', 'like a cat'] },
          { id: 'en_t_03_02', name: '22. Group Verbs / Phrasal Verbs / Verbal Idioms', keywords: ['phrasal verb', 'group verb', 'went back on', 'make out', 'make up', 'put off', 'put out', 'put up with'] },
        ],
      },
      {
        id: 'en_ch_04',
        chapterNumber: 'অধ্যায় ০৪',
        name: 'Tense, Voice, Narration ও Agreement',
        topics: [
          { id: 'en_t_04_01', name: '23. Identification of Tense ও 28. Sequence of Tense', keywords: ['tense', 'sequence of tense'] },
          { id: 'en_t_04_02', name: '24. Voice (Active & Passive Voice)', keywords: ['voice', 'active', 'passive', 'being seen', 'being arrested'] },
          { id: 'en_t_04_03', name: '25. Narration / Speech', keywords: ['narration', 'speech'] },
          { id: 'en_t_04_04', name: '26. Subject-Verb Agreement', keywords: ['subject-verb agreement'] },
          { id: 'en_t_04_05', name: '27. Right Form of Verb (Causative verbs, Modals)', keywords: ['right form of verb', 'modals', 'might be', 'causative'] },
        ],
      },
      {
        id: 'en_ch_05',
        chapterNumber: 'অধ্যায় ০৫',
        name: 'Sentence, Clause, Phrase ও Transformation',
        topics: [
          { id: 'en_t_05_01', name: '29. Conditional Sentence ও 34. Present Subjunctive', keywords: ['conditional', 'subjunctive'] },
          { id: 'en_t_05_02', name: '30. Parallelism, 31. Redundancy, 32. Inversion, 33. Affirmative-Negative, 35. Dangling Modifier', keywords: ['parallelism', 'redundancy', 'inversion', 'dangling modifier'] },
          { id: 'en_t_05_03', name: '36. Sentence (Kinds) ও 39. Simple, Complex, Compound Sentence', keywords: ['simple sentence', 'complex', 'compound', 'corrupt man', 'old man walking'] },
          { id: 'en_t_05_04', name: '37. Identification of Phrase ও 38. Identification of Clause', keywords: ['noun phrase', 'adjective phrase', 'noun clause', 'writing a diary', 'to depend on', 'bcs cadre'] },
          { id: 'en_t_05_05', name: '40. Tag Question ও 41. WH & Embedded Question', keywords: ['tag question', 'embedded question'] },
        ],
      },
      {
        id: 'en_ch_06',
        chapterNumber: 'অধ্যায় ০৬',
        name: 'Correction, Pinpoint Error ও Gap Filling',
        topics: [
          { id: 'en_t_06_01', name: '42. Correction ও 43. Pinpoint Error', keywords: ['correction', 'pinpoint error', 'correct sentence'] },
          { id: 'en_t_06_02', name: '44. Identifying Missing Word in a Sentence', keywords: ['fill in the blank', 'injured', 'missing word'] },
        ],
      },
      {
        id: 'en_ch_07',
        chapterNumber: 'অধ্যায় ০৭',
        name: 'Vocabulary, Idioms, Spelling ও Translation',
        topics: [
          { id: 'en_t_07_01', name: '45. Correct Spelling', keywords: ['spelling'] },
          { id: 'en_t_07_02', name: '46–48. Vocabulary, Synonym & Antonym', keywords: ['synonym', 'antonym', 'vocabulary'] },
          { id: 'en_t_07_03', name: '49. Idioms & Phrases ও 50. Foreign Phrases', keywords: ['idiom', 'by and large', 'cat out of the bag', 'foreign phrases'] },
          { id: 'en_t_07_04', name: '51. Substitution/Single Word, 52. Proverbs, 53. Difference Between Words', keywords: ['single word', 'proverbs', 'difference between'] },
          { id: 'en_t_07_05', name: '54. Translation ও 55–56. Miscellaneous, Analogy', keywords: ['translation', 'অনুবাদ', 'বঙ্গানুবাদ', 'এমন দেশটি', 'ঢাকার যাদুঘর', 'took the chair', 'analogy'] },
        ],
      },
      {
        id: 'en_ch_08',
        chapterNumber: 'অধ্যায় ০৮',
        name: 'English Literature',
        topics: [
          { id: 'en_t_08_01', name: '57. Literature (Literary terms, Titles, Authors & Works)', keywords: ['author', 'novel', 'drama', 'literary'] },
          { id: 'en_t_08_02', name: '58. Quotations ও 59. Figures of Speech', keywords: ['quotation', 'metaphor', 'simile', 'figures of speech'] },
        ],
      },
    ],
  },
  {
    id: 'math',
    name: 'গাণিতিক যুক্তি (Mathematics)',
    shortName: 'গণিত',
    marks: '১৫',
    sourceRef: "Khairul's Basic Math (8th Super Edition Plus) — ৪৮টি অধ্যায়",
    chapters: [
      {
        id: 'math_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'সংখ্যা (Number)',
        topics: [
          { id: 'math_t_01_01', name: 'বিভিন্ন ধরনের সংখ্যা, মূলদ-অমূলদ ও জটিল সংখ্যা', keywords: ['মৌলিক', 'মূলদ', 'অমূলদ', 'জটিল সংখ্যা', 'বাস্তব সংখ্যা'] },
          { id: 'math_t_01_02', name: 'ক্রমিক, ধারাবাহিক, বিভাজ্য ও ভাজক সংখ্যা', keywords: ['ক্রমিক', 'ধারাবাহিক', 'বিভাজ্য', 'ভাজক'] },
          { id: 'math_t_01_03', name: 'সমীকরণের মাধ্যমে সংখ্যা ও দুই অঙ্ক বিশিষ্ট সংখ্যা নির্ণয়', keywords: ['যোগফল', 'বিয়োগফল', 'গুণফল', 'বর্গের যোগফল', 'বর্গের পার্থক্য', 'দুই অঙ্ক'] },
        ],
      },
      {
        id: 'math_ch_02',
        chapterNumber: 'অধ্যায় ০২',
        name: 'ঐকিক নিয়ম (Unitary Method)',
        topics: [
          { id: 'math_t_02_01', name: 'ঐকিক নিয়মের সাধারণ, সময়-কাজ ও যাওয়া-আসা অঙ্ক', keywords: ['শ্রমিক', 'কৃষক', 'দিনে', 'ঘণ্টা', 'ঐকিক'] },
          { id: 'math_t_02_02', name: 'তিন-চার ধাপের ঐকিক, MDH Method ও পুরুষ-মহিলা-বালক', keywords: ['MDH', 'পুরুষ-মহিলা', 'খাল খনন', 'বিঘা'] },
        ],
      },
      {
        id: 'math_ch_03',
        chapterNumber: 'অধ্যায় ০৩',
        name: 'ল.সা.গু ও গ.সা.গু (L.C.M & H.C.F)',
        topics: [
          { id: 'math_t_03_01', name: 'গ.সা.গু, ল.সা.গু ও দুটি সংখ্যার সম্পর্ক', keywords: ['ল.সা.গু', 'গ.সা.গু'] },
          { id: 'math_t_03_02', name: 'অনুপাত, ভগ্নাংশ ও দশমিকের ল.সা.গু ও গ.সা.গু', keywords: ['ভগ্নাংশের ল.সা.গু'] },
        ],
      },
      {
        id: 'math_ch_04',
        chapterNumber: 'অধ্যায় ০৪',
        name: 'ভগ্নাংশ (Fraction)',
        topics: [
          { id: 'math_t_04_01', name: 'বৃহত্তম-ক্ষুদ্রতম ভগ্নাংশ, ভগ্নাংশের মান ও খুঁটি-ট্যাংক সংক্রান্ত প্রশ্ন', keywords: ['ভগ্নাংশ', 'লব', 'হর'] },
        ],
      },
      {
        id: 'math_ch_05',
        chapterNumber: 'অধ্যায় ০৫–০৭',
        name: 'দশমিক ভগ্নাংশ, সরলীকরণ ও বর্গ-বর্গমূল',
        topics: [
          { id: 'math_t_05_01', name: 'দশমিক সংখ্যা, পৌনঃপুনিক ও সরলীকরণ', keywords: ['দশমিক', 'পৌনঃপুনিক', 'সরল'] },
          { id: 'math_t_05_02', name: 'বর্গ, বর্গমূল ও ঘনমূল', keywords: ['বর্গমূল', 'পূর্ণ বর্গ', 'ঘনমূল'] },
        ],
      },
      {
        id: 'math_ch_08',
        chapterNumber: 'অধ্যায় ০৮–১১',
        name: 'ট্রেন, নৌকা-স্রোত, সময়-দূরত্ব ও নল-চৌবাচ্চা',
        topics: [
          { id: 'math_t_08_01', name: 'ট্রেন ও গতিবেগ এবং সময়-দূরত্ব', keywords: ['ট্রেন', 'গতিবেগ', 'দূরত্ব'] },
          { id: 'math_t_08_02', name: 'নৌকা ও স্রোত', keywords: ['নৌকা', 'স্রোত', 'অনুকূলে', 'প্রতিকূলে'] },
          { id: 'math_t_08_03', name: 'সময়-কাজ এবং নল-চৌবাচ্চা', keywords: ['নল', 'চৌবাচ্চা'] },
        ],
      },
      {
        id: 'math_ch_12',
        chapterNumber: 'অধ্যায় ১২',
        name: 'গড় (Average)',
        topics: [
          { id: 'math_t_12_01', name: 'সংখ্যার গড়, ক্রিকেটের গড় ও গড়ের হ্রাস-বৃদ্ধি', keywords: ['গড়', 'ক্রিকেট', 'ধারাবাহিক সংখ্যার গড়'] },
        ],
      },
      {
        id: 'math_ch_13',
        chapterNumber: 'অধ্যায় ১৩',
        name: 'শতকরা (Percentage)',
        topics: [
          { id: 'math_t_13_01', name: 'শতকরা হার (%) ও মান নির্ণয় (যার সাথে তুলনা তা নিচে)', keywords: ['শতকরা', 'শতাংশ', '%', 'হ্রাস-বৃদ্ধি'] },
          { id: 'math_t_13_02', name: 'কমিশন, ভর্তুকি, পাশ-ফেল এবং ভোট ও জনসংখ্যার শতকরা', keywords: ['কমিশন', 'ভর্তুকি', 'ভোট', 'বিক্রয়কর্মী', 'শতকরা'] },
        ],
      },
      {
        id: 'math_ch_14',
        chapterNumber: 'অধ্যায় ১৪',
        name: 'লাভ-ক্ষতি (Profit & Loss)',
        topics: [
          { id: 'math_t_14_01', name: 'ক্রয়মূল্য-বিক্রয়মূল্য, লাভ-ক্ষতির হার ও ছাড়', keywords: ['ক্রয়মূল্য', 'বিক্রয়মূল্য', 'লাভ', 'ক্ষতি', 'লোকসান'] },
        ],
      },
      {
        id: 'math_ch_15',
        chapterNumber: 'অধ্যায় ১৫',
        name: 'সরল ও যৌগিক মুনাফা (Simple & Compound Interest)',
        topics: [
          { id: 'math_t_15_01', name: 'মোট সুদ, সুদাসল, সুদের হার ও সময় নির্ণয়', keywords: ['সরল সুদ', 'সুদে-আসলে', 'সুদের হার', 'আসল', 'মুনাফা'] },
          { id: 'math_t_15_02', name: 'চক্রবৃদ্ধি বা যৌগিক মুনাফা', keywords: ['চক্রবৃদ্ধি', 'যৌগিক মুনাফা'] },
        ],
      },
      {
        id: 'math_ch_16',
        chapterNumber: 'অধ্যায় ১৬–২০',
        name: 'অনুপাত, এলিগেশন, মিশ্রণ, অংশীদারি ও বয়স',
        topics: [
          { id: 'math_t_16_01', name: 'অনুপাত-সমানুপাত ও আয়-ব্যয় সঞ্চয় (Ratio Method)', keywords: ['অনুপাত', 'সঞ্চয়', 'আয়', 'ব্যয়', 'বেতন'] },
          { id: 'math_t_16_02', name: 'এলিগেশন (Rule of Alligation) ও মিশ্রণ (Mixture)', keywords: ['নোট', 'সোনা ও তামা', 'এলিগেশন', 'মিশ্রণ'] },
          { id: 'math_t_16_03', name: 'অংশীদারি কারবার ও বয়স সংক্রান্ত সমস্যা', keywords: ['অংশীদারি', 'পিতা ও পুত্র', 'বর্তমান বয়স'] },
        ],
      },
      {
        id: 'math_ch_21',
        chapterNumber: 'অধ্যায় ২১–২২',
        name: 'পরিমাপ, একক ও Special Part',
        topics: [
          { id: 'math_t_21_01', name: 'দৈর্ঘ্য, ক্ষেত্রফল, ওজন ও আয়তন পরিমাপ', keywords: ['পরিমাপ', 'একক', 'মিটার', 'কেজি'] },
        ],
      },
      {
        id: 'math_ch_23',
        chapterNumber: 'অধ্যায় ২৩–২৬',
        name: 'মান নির্ণয়, উৎপাদক, ফাংশন ও বীজগাণিতিক ল.সা.গু',
        topics: [
          { id: 'math_t_23_01', name: 'বীজগাণিতিক মান নির্ণয়, বর্গ-ঘন সূত্র ও উৎপাদকে বিশ্লেষণ', keywords: ['উৎপাদক', 'মান নির্ণয়', 'ফাংশন'] },
          { id: 'math_t_23_02', name: 'ম্যাট্রিক্স, নির্ণায়ক ও ক্যালকুলাস (অন্তরীকরণ ও সমাকলন)', keywords: ['ম্যাট্রিক্স', 'নির্ণায়ক', 'অন্তরীকরণ', 'সমাকলন', 'লিমিট'] },
        ],
      },
      {
        id: 'math_ch_27',
        chapterNumber: 'অধ্যায় ২৭–২৯',
        name: 'সূচক, লগারিদম এবং সমান্তর ও গুণোত্তর ধারা',
        topics: [
          { id: 'math_t_27_01', name: 'সূচক (Exponent) ও লগারিদম (Logarithm)', keywords: ['সূচক', 'লগারিদম', 'log'] },
          { id: 'math_t_27_02', name: 'সমান্তর ও গুণোত্তর ধারা (Series)', keywords: ['ধারা', 'কততম পদ', 'সমান্তর', 'গুণোত্তর', 'সমষ্টি'] },
        ],
      },
      {
        id: 'math_ch_30',
        chapterNumber: 'অধ্যায় ৩০–৩২',
        name: 'সরল, সহ-সমীকরণ ও দ্বিঘাত সমীকরণ',
        topics: [
          { id: 'math_t_30_01', name: 'সরল সমীকরণ, সহ-সমীকরণ ও দ্বিঘাত সমীকরণ', keywords: ['সমীকরণ', 'সহ-সমীকরণ', 'দ্বিঘাত'] },
        ],
      },
      {
        id: 'math_ch_33',
        chapterNumber: 'অধ্যায় ৩৩–৩৮',
        name: 'সেট-ভেনচিত্র, বিন্যাস, সমাবেশ, সম্ভাব্যতা, অসমতা ও পরিসংখ্যান',
        topics: [
          { id: 'math_t_33_01', name: 'সেট ও ভেনচিত্র এবং অসমতা ও পরিসংখ্যান', keywords: ['সেট', 'ভেনচিত্র', 'অসমতা', 'পরিসংখ্যান'] },
          { id: 'math_t_33_02', name: 'বিন্যাস (Permutation) ও সমাবেশ (Combination)', keywords: ['বিন্যাস', 'সমাবেশ', 'করমর্দন'] },
          { id: 'math_t_33_03', name: 'সম্ভাব্যতা (Probability)', keywords: ['সম্ভাব্যতা', 'দৈবভাবে', 'রোল নম্বর', 'মুদ্রা', 'ছক্কা'] },
        ],
      },
      {
        id: 'math_ch_39',
        chapterNumber: 'অধ্যায় ৩৯–৪৫',
        name: 'জ্যামিতি (রেখা-কোণ, ত্রিভুজ, চতুর্ভুজ, বহুভুজ, বৃত্ত, ঘন ও স্থানাঙ্ক)',
        topics: [
          { id: 'math_t_39_01', name: 'রেখা-কোণ, ত্রিভুজ ও পিথাগোরাসের উপপাদ্য', keywords: ['রেখা', 'কোণ', 'ত্রিভুজ', 'সমকোণী'] },
          { id: 'math_t_39_02', name: 'চতুর্ভুজ (আয়তক্ষেত্র, বর্গ, রম্বস, ট্রাপিজিয়াম) ও বহুভুজ', keywords: ['আয়তক্ষেত্র', 'বর্গ', 'দৈর্ঘ্য', 'প্রস্থ', 'চতুর্ভুজ'] },
          { id: 'math_t_39_03', name: 'বৃত্ত, ঘন জ্যামিতি ও স্থানাঙ্ক জ্যামিতি', keywords: ['বৃত্ত', 'ঘনক', 'সিলিন্ডার', 'স্থানাঙ্ক', 'ঢাল'] },
        ],
      },
      {
        id: 'math_ch_46',
        chapterNumber: 'অধ্যায় ৪৬–৪৭',
        name: 'ত্রিকোণমিতি ও পরিমিতি',
        topics: [
          { id: 'math_t_46_01', name: 'ত্রিকোণমিতি (দূরত্ব ও উচ্চতা) ও পরিমিতি', keywords: ['ত্রিকোণমিতি', 'মই', 'কোণে উন্নীত', 'দেয়াল', 'পরিমিতি'] },
        ],
      },
    ],
  },
  {
    id: 'bangladesh',
    name: 'বাংলাদেশ বিষয়াবলি ও সাধারণ জ্ঞান',
    shortName: 'বাংলাদেশ',
    marks: '৩০',
    sourceRef: "George's MP3 বাংলাদেশ (১ম খণ্ড) ও বিসিএস প্রিলিমিনারি সিলেবাস",
    chapters: [
      {
        id: 'bd_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'বাংলার প্রাচীন, মুসলিম ও ব্রিটিশ আমলের ইতিহাস',
        topics: [
          { id: 'bd_t_01_01', name: 'প্রাচীন বাংলার জনপদ, পরিব্রাজক, পাল ও সেন বংশ', keywords: ['জনপদ', 'পুণ্ড্র', 'বঙ্গ', 'ফা-হিয়েন', 'হিউয়েন সাং', 'পাল'] },
          { id: 'bd_t_01_02', name: 'মুসলিম শাসন, সুলতানি, মুঘল ও নবাবী আমল', keywords: ['বাঙ্গালা', 'ইলিয়াস শাহ', 'মুর্শিদকুলি খান', 'নবাব', 'সুলতানি'] },
          { id: 'bd_t_01_03', name: 'ব্রিটিশ শাসনামল, বঙ্গভঙ্গ ও ব্রিটিশবিরোধী আন্দোলন', keywords: ['বঙ্গভঙ্গ', '১৯০৫', 'সিপাহী', 'নবজাগরণ'] },
        ],
      },
      {
        id: 'bd_ch_02',
        chapterNumber: 'অধ্যায় ০২',
        name: 'পাকিস্তান আমল, ভাষা আন্দোলন ও স্বাধিকার সংগ্রাম',
        topics: [
          { id: 'bd_t_02_01', name: 'ভাষা আন্দোলন, তমদ্দুন মজলিশ ও আন্তর্জাতিক মাতৃভাষা দিবস', keywords: ['তমদ্দুন', 'আবুল কাশেম', 'একুশে ফেব্রুয়ারি', 'UNESCO', 'আবদুল গাফফার', 'সিয়েরা লিওন'] },
          { id: 'bd_t_02_02', name: '১৯৫৪ নির্বাচন, ৬ দফা, ৬৯ গণঅভ্যুত্থান ও ৭০ নির্বাচন', keywords: ['ছয় দফা', 'আগরতলা', 'যুক্তফ্রন্ট', 'গণঅভ্যুত্থান'] },
        ],
      },
      {
        id: 'bd_ch_03',
        chapterNumber: 'অধ্যায় ০৩',
        name: 'মহান মুক্তিযুদ্ধ ও বাংলাদেশের অভ্যুদয়',
        topics: [
          { id: 'bd_t_03_01', name: '৭ মার্চের ভাষণ, অপারেশন সার্চলাইট ও মুজিবনগর সরকার', keywords: ['৭ মার্চ', 'মুজিবনগর', 'কামারুজ্জামান', 'তাজউদ্দীন', 'স্বাধীনতার ঘোষণা'] },
          { id: 'bd_t_03_02', name: 'মুক্তিযুদ্ধের রণকৌশল, খেতাব ও বৈদেশিক সমর্থন', keywords: ['বীর বিক্রম', 'বীরশ্রেষ্ঠ', 'কনসার্ট ফর বাংলাদেশ', 'বিদেশি'] },
        ],
      },
      {
        id: 'bd_ch_04',
        chapterNumber: 'অধ্যায় ০৪',
        name: 'বাংলাদেশের সংবিধান ও রাজনৈতিক ব্যবস্থা',
        topics: [
          { id: 'bd_t_04_01', name: 'সংবিধানের প্রস্তাবনা, মূলনীতি, মৌলিক অধিকার ও অনুচ্ছেদসমূহ', keywords: ['সংবিধান', 'সুপ্রিম কোর্ট', 'অনুচ্ছেদ', 'মৌলিক অধিকার', 'ধর্মীয় স্বাধীনতা'] },
          { id: 'bd_t_04_02', name: 'সরকার ব্যবস্থা, আইন-শাসন-বিচার বিভাগ ও স্থানীয় সরকার', keywords: ['এককেন্দ্রিক', 'সংসদীয়', 'সরকার পদ্ধতি', 'প্রশাসন'] },
        ],
      },
      {
        id: 'bd_ch_05',
        chapterNumber: 'অধ্যায় ০৫',
        name: 'বাংলাদেশের অর্থনীতি, ব্যাংকিং ও উন্নয়ন পরিকল্পনা',
        topics: [
          { id: 'bd_t_05_01', name: 'জিডিপি, প্রবৃদ্ধি, রেমিট্যান্স, বিশ্বব্যাংক ও প্রেক্ষিত পরিকল্পনা', keywords: ['জিডিপি', 'GDP', 'রেমিট্যান্স', 'প্রবাসী আয়', 'নিম্ন-মধ্যম আয়', 'প্রেক্ষিত পরিকল্পনা'] },
          { id: 'bd_t_05_02', name: 'জনসংখ্যা, আদমশুমারি, শিল্প ও বাণিজ্য', keywords: ['আদমশুমারি', 'জনসংখ্যা', 'BSTI', 'বিনিয়োগ', 'জনশক্তি'] },
        ],
      },
      {
        id: 'bd_ch_06',
        chapterNumber: 'অধ্যায় ০৬',
        name: 'বাংলাদেশের কৃষি, প্রাকৃতিক সম্পদ, নদ-নদী ও ভৌগোলিক পরিচিতি',
        topics: [
          { id: 'bd_t_06_01', name: 'কৃষি, চা বাগান, জুম চাষ ও সেচ প্রকল্প', keywords: ['জুম চাষ', 'চা বাগান', 'মৌলভীবাজার', 'জি-কে প্রকল্প'] },
          { id: 'bd_t_06_02', name: 'খনিজ ও শক্তি সম্পদ (গ্যাসক্ষেত্র, বিদ্যুৎকেন্দ্র) ও নদ-নদী', keywords: ['গ্যাসক্ষেত্র', 'তিতাস', 'বড়পুকুরিয়া', 'ব্রহ্মপুত্র', 'ডাউকি', 'গঙ্গা পানি'] },
        ],
      },
      {
        id: 'bd_ch_07',
        chapterNumber: 'অধ্যায় ০৭',
        name: 'পরিবহন, যোগাযোগ, গণমাধ্যম, সংস্কৃতি ও সাম্প্রতিক বাংলাদেশ',
        topics: [
          { id: 'bd_t_07_01', name: 'মেগা প্রকল্প, বন্দর, রেলওয়ে ও বঙ্গবন্ধু স্যাটেলাইট', keywords: ['পদ্মা সেতু', 'স্থলবন্দর', 'নদীবন্দর', 'রেলওয়ে', 'স্যাটেলাইট', 'মেট্রোরেল'] },
          { id: 'bd_t_07_02', name: 'জাতীয় প্রতীক, গণমাধ্যম, পত্রিকা, সংস্কৃতি ও ক্ষুদ্র নৃ-গোষ্ঠী', keywords: ['জাতীয় প্রতীক', 'তারকা', 'ক্ষুদ্র নৃগোষ্ঠী', 'টিভি চ্যানেল', 'প্রধান তথ্য কমিশনার', 'শনিবারের চিঠি'] },
        ],
      },
    ],
  },
  {
    id: 'international',
    name: 'আন্তর্জাতিক বিষয়াবলি',
    shortName: 'আন্তর্জাতিক',
    marks: '২০',
    sourceRef: 'বিসিএস প্রিলিমিনারি সিলেবাস (সম্প্রসারণযোগ্য কাঠামো)',
    chapters: [
      {
        id: 'intl_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'বৈশ্বিক ইতিহাস, আঞ্চলিক ও আন্তর্জাতিক ব্যবস্থা ও ভূ-রাজনীতি',
        topics: [
          { id: 'intl_t_01_01', name: 'সভ্যতা, বিশ্বযুদ্ধ, স্নায়ুযুদ্ধ ও ভূ-রাজনীতি', keywords: ['ভূ-রাজনীতি', 'বিশ্বযুদ্ধ'] },
        ],
      },
      {
        id: 'intl_ch_02',
        chapterNumber: 'অধ্যায় ০২',
        name: 'আন্তর্জাতিক নিরাপত্তা ও আন্তঃরাষ্ট্রীয় ক্ষমতা সম্পর্ক',
        topics: [
          { id: 'intl_t_02_01', name: 'নিরাপত্তা জোট, নিরস্ত্রীকরণ ও কূটনীতি', keywords: ['ন্যাটো', 'নিরাপত্তা'] },
        ],
      },
      {
        id: 'intl_ch_03',
        chapterNumber: 'অধ্যায় ০৩',
        name: 'আন্তর্জাতিক সংগঠনসমূহ, পরিবেশগত ইস্যু ও বৈশ্বিক অর্থনীতি',
        topics: [
          { id: 'intl_t_03_01', name: 'জাতিসংঘ, বিশ্বব্যাংক, আইএমএফ ও আঞ্চলিক জোট', keywords: ['জাতিসংঘ', 'ইউনেস্কো', 'বিশ্বব্যাংক'] },
        ],
      },
    ],
  },
  {
    id: 'ict',
    name: 'কম্পিউটার ও তথ্য প্রযুক্তি',
    shortName: 'আইসিটি',
    marks: '১৫',
    sourceRef: 'বিসিএস প্রিলিমিনারি সিলেবাস ও সাম্প্রতিক আইসিটি অংশ',
    chapters: [
      {
        id: 'ict_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'কম্পিউটার অঙ্গসংগঠন, নম্বর ব্যবস্থা ও অপারেটিং সিস্টেম',
        topics: [
          { id: 'ict_t_01_01', name: 'কম্পিউটার পেরিফেরালস, CPU, মেমোরি ও নম্বর ব্যবস্থা', keywords: ['CPU', 'ALU', 'OCR', 'বাইনারি'] },
          { id: 'ict_t_01_02', name: 'অপারেটিং সিস্টেম, ডেটাবেইস, ভাইরাস ও সাইবার নিরাপত্তা', keywords: ['ডেটাবেইস', 'ফায়ারওয়াল', 'রোবটিক্স'] },
        ],
      },
      {
        id: 'ict_ch_02',
        chapterNumber: 'অধ্যায় ০২',
        name: 'তথ্যপ্রযুক্তি, নেটওয়ার্কিং ও ডিজিটাল বাংলাদেশ উদ্যোগ',
        topics: [
          { id: 'ict_t_02_01', name: 'ইন্টারনেট, মোবাইল প্রযুক্তি, সাবমেরিন ক্যাবল ও দেশীয় প্ল্যাটফর্ম', keywords: ['সাবমেরিন ক্যাবল', 'jogajog', 'alapon', 'সোশ্যাল মিডিয়া', 'অ্যাপ', 'বাঘ', '5G'] },
        ],
      },
    ],
  },
  {
    id: 'science',
    name: 'সাধারণ বিজ্ঞান',
    shortName: 'বিজ্ঞান',
    marks: '১৫',
    sourceRef: 'বিসিএস প্রিলিমিনারি সিলেবাস',
    chapters: [
      {
        id: 'sci_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'ভৌত বিজ্ঞান',
        topics: [
          { id: 'sci_t_01_01', name: 'পদার্থ, এটম, এসিড-ক্ষার, তাপ, আলো, তড়িৎ ও চুম্বক', keywords: ['এটম', 'তড়িৎ', 'আলো'] },
        ],
      },
      {
        id: 'sci_ch_02',
        chapterNumber: 'অধ্যায় ০২',
        name: 'জীববিজ্ঞান ও আধুনিক বিজ্ঞান',
        topics: [
          { id: 'sci_t_02_01', name: 'কোষ, জেনেটিক্স, খাদ্য-পুষ্টি, রোগ ও মহাকাশ বিজ্ঞান', keywords: ['ভিটামিন', 'ভাইরাস', 'কোষ'] },
          { id: 'sci_t_02_02', name: 'মানবদেহ, অ্যানাটমি ও চিকিৎসাবিজ্ঞান', keywords: ['অ্যানাটমি', 'রোগ', 'চিকিৎসা', 'স্নায়ুতন্ত্র', 'রক্ত'] },
        ],
      },
    ],
  },
  {
    id: 'geography',
    name: 'ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা',
    shortName: 'ভূগোল',
    marks: '১০',
    sourceRef: 'বিসিএস প্রিলিমিনারি সিলেবাস',
    chapters: [
      {
        id: 'geo_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'বাংলাদেশ ও বৈশ্বিক ভৌগোলিক অবস্থান ও দুর্যোগ ব্যবস্থাপনা',
        topics: [
          { id: 'geo_t_01_01', name: 'অঞ্চলভিত্তিক ভৌগোলিক অবস্থান, জলবায়ু পরিবর্তন ও প্রাকৃতিক দুর্যোগ', keywords: ['দুর্যোগ', 'ভূমিকম্প', 'জলবায়ু'] },
        ],
      },
    ],
  },
  {
    id: 'mental_ability',
    name: 'মানসিক দক্ষতা',
    shortName: 'মানসিক দক্ষতা',
    marks: '১৫',
    sourceRef: 'বিসিএস প্রিলিমিনারি সিলেবাস',
    chapters: [
      {
        id: 'ma_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'ভাষাগত যৌক্তিক বিচার, সমস্যা সমাধান ও সংখ্যাগত ক্ষমতা',
        topics: [
          { id: 'ma_t_01_01', name: 'ভার্বাল রিজনিং, যান্ত্রিক দক্ষতা, স্থানাঙ্ক সম্পর্ক ও সংখ্যাগত ক্ষমতা', keywords: ['যৌক্তিক', 'স্থানাঙ্ক'] },
        ],
      },
    ],
  },
  {
    id: 'ethics',
    name: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
    shortName: 'সুশাসন',
    marks: '১০',
    sourceRef: 'বিসিএস প্রিলিমিনারি সিলেবাস',
    chapters: [
      {
        id: 'eth_ch_01',
        chapterNumber: 'অধ্যায় ০১',
        name: 'মূল্যবোধ, নৈতিকতা ও সুশাসনের ধারণা',
        topics: [
          { id: 'eth_t_01_01', name: 'সুশাসনের উপাদান, গুরুত্ব ও জাতীয় উন্নয়নে প্রভাব', keywords: ['সুশাসন', 'মূল্যবোধ', 'নৈতিকতা'] },
        ],
      },
    ],
  },
];
