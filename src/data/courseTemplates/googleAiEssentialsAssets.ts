// ABOUTME: Static map of the 37 extracted slide images for Google AI Essentials Courses 1, 2, 3 and 5.
// ABOUTME: Keys match the package's asset paths; values are Lovable CDN asset pointers.

import a0 from '@/assets/guided-labs/gae/course1_lesson01_slide2_2.jpg.asset.json';
import a1 from '@/assets/guided-labs/gae/course1_lesson01_slide5_1.jpg.asset.json';
import a2 from '@/assets/guided-labs/gae/course1_lesson02_slide11_1.jpg.asset.json';
import a3 from '@/assets/guided-labs/gae/course1_lesson02_slide11_2.jpg.asset.json';
import a4 from '@/assets/guided-labs/gae/course1_lesson04_slide23_1.jpg.asset.json';
import a5 from '@/assets/guided-labs/gae/course1_lesson04_slide23_2.jpg.asset.json';
import a6 from '@/assets/guided-labs/gae/course1_lesson05_slide24_2.jpg.asset.json';
import a7 from '@/assets/guided-labs/gae/course1_lesson05_slide25_1.jpg.asset.json';
import a8 from '@/assets/guided-labs/gae/course1_lesson06_slide29_1.jpg.asset.json';
import a9 from '@/assets/guided-labs/gae/course1_lesson06_slide30_2.jpg.asset.json';
import a10 from '@/assets/guided-labs/gae/course2_lesson07_slide33_1.jpg.asset.json';
import a11 from '@/assets/guided-labs/gae/course2_lesson07_slide34_2.jpg.asset.json';
import a12 from '@/assets/guided-labs/gae/course2_lesson09_slide39_2.jpg.asset.json';
import a13 from '@/assets/guided-labs/gae/course2_lesson09_slide40_1.jpg.asset.json';
import a14 from '@/assets/guided-labs/gae/course2_lesson10_slide41_1.jpg.asset.json';
import a15 from '@/assets/guided-labs/gae/course2_lesson10_slide42_2.jpg.asset.json';
import a16 from '@/assets/guided-labs/gae/course2_lesson11_slide43_1.jpg.asset.json';
import a17 from '@/assets/guided-labs/gae/course2_lesson11_slide43_2.jpg.asset.json';
// Keep the authentic controls while masking the unverified prompt addresses and API-like text.
import a18 from '@/assets/guided-labs/gae/slide47-privacy-redacted.png.asset.json';
import a19 from '@/assets/guided-labs/gae/course2_lesson12_slide48_1.jpg.asset.json';
import a20 from '@/assets/guided-labs/gae/course2_lesson13_slide53_2.jpg.asset.json';
import a21 from '@/assets/guided-labs/gae/course2_lesson13_slide54_1.jpg.asset.json';
import a22 from '@/assets/guided-labs/gae/course3_lesson14_slide60_1.jpg.asset.json';
import a23 from '@/assets/guided-labs/gae/course3_lesson15_slide61_1.jpg.asset.json';
import a24 from '@/assets/guided-labs/gae/course3_lesson16_slide62_1.jpg.asset.json';
import a25 from '@/assets/guided-labs/gae/course3_lesson16_slide63_2.jpg.asset.json';
import a26 from '@/assets/guided-labs/gae/course5_lesson26_slide98_2.jpg.asset.json';
import a27 from '@/assets/guided-labs/gae/course5_lesson26_slide99_1.jpg.asset.json';
import a28 from '@/assets/guided-labs/gae/course5_lesson27_slide100_1.jpg.asset.json';
import a29 from '@/assets/guided-labs/gae/course5_lesson27_slide101_2.jpg.asset.json';
import a30 from '@/assets/guided-labs/gae/course5_lesson28_slide102_1.jpg.asset.json';
import a31 from '@/assets/guided-labs/gae/course5_lesson28_slide102_2.jpg.asset.json';
import a32 from '@/assets/guided-labs/gae/course5_lesson29_slide105_1.jpg.asset.json';
import a33 from '@/assets/guided-labs/gae/course5_lesson30_slide108_1.jpg.asset.json';
import a34 from '@/assets/guided-labs/gae/course5_lesson30_slide108_2.jpg.asset.json';
import a35 from '@/assets/guided-labs/gae/course5_lesson31_slide109_1.jpg.asset.json';
import a36 from '@/assets/guided-labs/gae/course5_lesson31_slide110_2.jpg.asset.json';
import transformerVideo from '@/assets/guided-labs/gae/course1_llm_transformer_explainer_slide94.mp4.asset.json';
import transformerPoster from '@/assets/guided-labs/gae/course1_llm_transformer_explainer_slide94_poster.png.asset.json';
import type { GuidedSupplementaryMedia } from '@/components/course/learn/guided/guidedLesson';

export const GAE_ASSETS: Record<string, { url: string }> = {
  'assets/course1_lesson01_slide2_2.jpg': a0,
  'assets/course1_lesson01_slide5_1.jpg': a1,
  'assets/course1_lesson02_slide11_1.jpg': a2,
  'assets/course1_lesson02_slide11_2.jpg': a3,
  'assets/course1_lesson04_slide23_1.jpg': a4,
  'assets/course1_lesson04_slide23_2.jpg': a5,
  'assets/course1_lesson05_slide24_2.jpg': a6,
  'assets/course1_lesson05_slide25_1.jpg': a7,
  'assets/course1_lesson06_slide29_1.jpg': a8,
  'assets/course1_lesson06_slide30_2.jpg': a9,
  'assets/course2_lesson07_slide33_1.jpg': a10,
  'assets/course2_lesson07_slide34_2.jpg': a11,
  'assets/course2_lesson09_slide39_2.jpg': a12,
  'assets/course2_lesson09_slide40_1.jpg': a13,
  'assets/course2_lesson10_slide41_1.jpg': a14,
  'assets/course2_lesson10_slide42_2.jpg': a15,
  'assets/course2_lesson11_slide43_1.jpg': a16,
  'assets/course2_lesson11_slide43_2.jpg': a17,
  'assets/course2_lesson12_slide47_2.jpg': a18,
  'assets/course2_lesson12_slide48_1.jpg': a19,
  'assets/course2_lesson13_slide53_2.jpg': a20,
  'assets/course2_lesson13_slide54_1.jpg': a21,
  'assets/course3_lesson14_slide60_1.jpg': a22,
  'assets/course3_lesson15_slide61_1.jpg': a23,
  'assets/course3_lesson16_slide62_1.jpg': a24,
  'assets/course3_lesson16_slide63_2.jpg': a25,
  'assets/course5_lesson26_slide98_2.jpg': a26,
  'assets/course5_lesson26_slide99_1.jpg': a27,
  'assets/course5_lesson27_slide100_1.jpg': a28,
  'assets/course5_lesson27_slide101_2.jpg': a29,
  'assets/course5_lesson28_slide102_1.jpg': a30,
  'assets/course5_lesson28_slide102_2.jpg': a31,
  'assets/course5_lesson29_slide105_1.jpg': a32,
  'assets/course5_lesson30_slide108_1.jpg': a33,
  'assets/course5_lesson30_slide108_2.jpg': a34,
  'assets/course5_lesson31_slide109_1.jpg': a35,
  'assets/course5_lesson31_slide110_2.jpg': a36,
};

/**
 * Optional extra media per lesson id. The slide 94 recording sits in the Course 4 slide range of the deck but shows
 * how a language model picks its next word, so the owner placed it with the Course 1 language-model lesson.
 * Both files are the unedited originals from the deck (ppt/media/media8.mp4 and ppt/media/image88.png).
 */
export const GAE_SUPPLEMENTARY_MEDIA: Record<string, GuidedSupplementaryMedia[]> = {
  'gae-c1-l05': [
    {
      title: 'Watch a language model choose its next word',
      description:
        'A silent screen recording of about four minutes. The presenter types a sentence into Transformer Explainer, a free teaching tool that runs a small language model (GPT-2) in the browser. The screen shows the sentence split into word pieces, the model weighing how those pieces relate to each other, and a ranked list of likely next words with their percentages. The presenter also moves the temperature setting between low and high values: a low value concentrates the percentages on the top words, and a high value spreads them out so less likely words are picked more often. This is optional and not needed for the checkpoint.',
      videoUrl: transformerVideo.url,
      posterUrl: transformerPoster.url,
      sourceLabel: 'Google AI Essentials v3 compressed.pptx, slide 94 (original recording and poster, unedited)',
      attribution: {
        label: 'Tool shown: Transformer Explainer by the Polo Club of Data Science at Georgia Tech (open source, MIT License)',
        url: 'https://poloclub.github.io/transformer-explainer/',
      },
    },
  ],
};
