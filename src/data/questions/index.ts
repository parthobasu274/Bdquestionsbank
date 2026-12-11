import { QuestionRecord } from '../../types/questionBank';
import { BANGLA_QUESTIONS } from './bangla';
import { BANGLADESH_QUESTIONS } from './bangladesh';
import { ENGLISH_QUESTIONS } from './english';
import { MATH_QUESTIONS } from './math';
import { NSI_BANGLA_QUESTIONS } from './nsiBangla';
import { NSI_BANGLADESH_QUESTIONS } from './nsiBangladesh';
import { NSI_ENGLISH_QUESTIONS } from './nsiEnglish';
import { NSI_GENERAL_MENTAL_ETHICS_QUESTIONS } from './nsiGeneralMentalEthics';
import { NSI_INTERNATIONAL_QUESTIONS } from './nsiInternational';
import { NSI_MATH_QUESTIONS } from './nsiMath';
import { NSI_SCIENCE_ICT_QUESTIONS } from './nsiScienceIct';

export const INITIAL_QUESTIONS: QuestionRecord[] = [
  ...BANGLA_QUESTIONS,
  ...ENGLISH_QUESTIONS,
  ...MATH_QUESTIONS,
  ...BANGLADESH_QUESTIONS,
  ...NSI_BANGLA_QUESTIONS,
  ...NSI_ENGLISH_QUESTIONS,
  ...NSI_MATH_QUESTIONS,
  ...NSI_BANGLADESH_QUESTIONS,
  ...NSI_INTERNATIONAL_QUESTIONS,
  ...NSI_SCIENCE_ICT_QUESTIONS,
  ...NSI_GENERAL_MENTAL_ETHICS_QUESTIONS,
];
