import type { BaseGameStrings } from '../types';

export interface SustainedAttentionStrings extends BaseGameStrings {
  ruleX: string;
  ruleAX: string;
  ruleSART: string;
  getReady: string;
  tapArea: string;
  tapHint: string;
}

export const strings: { en: SustainedAttentionStrings; ar: SustainedAttentionStrings } = {
  en: {
    name: 'Sustained Attention',
    tagline: 'Stay with the stream',
    rule: 'Watch the characters one by one and tap only when the rule says so.',
    ruleX: 'Tap when you see X',
    ruleAX: 'Tap X only when it comes right after A',
    ruleSART: 'Tap for every digit except 3',
    getReady: 'Get ready…',
    tapArea: 'Tap area',
    tapHint: 'Tap anywhere in this area to respond',
  },
  ar: {
    name: 'الانتباه المستمر',
    tagline: 'ابق مع التسلسل حتى النهاية',
    rule: 'راقب الرموز واحداً تلو الآخر، واضغط فقط عندما تنطبق القاعدة.',
    ruleX: 'اضغط عندما ترى الحرف «س»',
    ruleAX: 'اضغط على «س» فقط إذا جاء مباشرة بعد «ع»',
    ruleSART: 'اضغط عند كل رقم ما عدا 3',
    getReady: 'استعد…',
    tapArea: 'منطقة الضغط',
    tapHint: 'اضغط في أي مكان داخل هذه المنطقة للاستجابة',
  },
};
