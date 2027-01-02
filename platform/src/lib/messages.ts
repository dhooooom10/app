import type { ApiError } from "./api";
import type { I18n } from "./i18n";
import type { Check } from "../../shared/api";
import type { Issue } from "../../shared/template";
import { formatPhone } from "../../shared/phone-lite";

type T = [ar: string, en: string];
const ERR: Record<string, T> = {
  network: ["تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.", "Couldn't reach the server. Check your connection and try again."],
  server_error: ["حدث خطأ لدينا ولم تُنفَّذ العملية. أعد المحاولة بعد قليل.", "Something failed on our side and nothing was changed. Try again shortly."],
  too_many: ["بلغت الحد الأقصى لعدد العناصر المحفوظة. احذف ما لا تحتاجه ثم أعد المحاولة.", "You've reached the maximum number of saved items. Delete some and try again."],
  rate_limited: ["محاولات كثيرة متتالية. انتظر دقيقة ثم أعد المحاولة.", "Too many attempts. Wait a minute and try again."],
  signup_closed: ["التسجيل متاح حالياً لمن دُعي فقط. استخدم البريد الذي وصلتك عليه الدعوة.", "Sign-up is by invitation for now. Use the email address that was invited."],
  code_required: ["أدخل رمز التحقق من تطبيق المصادقة.", "Enter the code from your authenticator app."],
  code_wrong: ["الرمز غير صحيح أو استُخدم. انتظر الرمز التالي وجرّبه.", "That code is wrong or already used. Wait for the next one."],
  two_factor_on: ["التحقق بخطوتين مفعّل بالفعل. حدّث الصفحة.", "Two-step sign-in is already on. Refresh the page."],
  bad_credentials: ["البريد أو كلمة المرور غير صحيحة.", "The email or password is incorrect."],
  wrong_password: ["كلمة المرور الحالية غير صحيحة.", "The current password is incorrect."],
  email_taken: ["يوجد حساب بهذا البريد. سجّل الدخول أو استعد كلمة المرور.", "An account already uses this email. Sign in or reset the password."],
  token_invalid: ["انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطاً جديداً.", "This link has expired or was already used. Request a new one."],
  not_reachable: ["حُفظ الرقم، لكن صاحبه أوقف رسائلك أو سحب موافقته، فلا يمكن مراسلته.", "Saved, but this person opted out or withdrew consent, so they can't be messaged."],
  link_code: ["الرمز غير صحيح أو انتهت مهلته. أنشئ رمزاً جديداً من صفحة الحساب في رَسِل.", "That code is wrong or has expired. Create a new one on your RASEL account page."],
  invalid_input: ["بعض الحقول غير مكتملة أو غير صحيحة. راجعها ثم أعد المحاولة.", "Some fields are missing or invalid. Review them and try again."],
  forbidden: ["دورك في هذه الجهة لا يسمح بهذا الإجراء. اطلبه من مدير الحساب.", "Your role doesn't allow this. Ask the account admin."],
  not_found: ["هذا العنصر غير موجود أو حُذف.", "This item doesn't exist or was deleted."],
  tenant_suspended: ["الحساب موقوف. تواصل مع الدعم لإعادة تفعيله.", "This account is suspended. Contact support to restore it."],
  email_unverified: ["أكّد بريدك الإلكتروني أولاً من الرابط الذي أرسلناه إليك.", "Confirm your email first using the link we sent you."],
  phone_invalid: ["رقم الجوال غير صحيح. اكتبه مع رمز الدولة، مثل ‎+966 5xxxxxxxx.", "This phone number isn't valid. Include the country code."],
  group_exists: ["توجد مجموعة بهذا الاسم. اختر اسماً آخر.", "A group with this name exists. Choose another name."],
  suppression_locked: ["طلب هذا المستلم إيقاف الرسائل بنفسه، فلا يمكن رفع المنع إلا إذا أرسل هو كلمة «اشتراك».", "This person opted out. Only they can undo it, by sending “subscribe”."],
  file_type: ["نوع الملف غير مدعوم. المتاح: JPG وPNG وMP4 وPDF.", "Unsupported file. Use JPG, PNG, MP4 or PDF."],
  file_too_large: ["الملف أكبر من الحد المسموح (الصور 5، الفيديو 16، المستندات 20 ميجابايت).", "The file is too large (images 5 MB, video 16 MB, documents 20 MB)."],
  media_invalid: ["الملف المختار غير متاح. ارفعه من جديد.", "The selected file isn't available. Upload it again."],
  template_locked: ["أُرسلت هذه الرسالة إلى Meta فلا يمكن تعديلها. انسخها وعدّل النسخة.", "This message was already sent to Meta. Duplicate it and edit the copy."],
  template_in_use: ["هذه الرسالة مستخدمة في حملة، فلا يمكن حذفها.", "This message is used by a campaign and can't be deleted."],
  template_positional: ["يستخدم هذا القالب متغيرات مرقّمة أُنشئت خارج المنصة، فلا يمكن نسخه هنا.", "This template uses numbered variables created elsewhere and can't be copied here."],
  template_invalid: ["في الرسالة ملاحظات يجب إصلاحها قبل إرسالها للاعتماد.", "Fix the highlighted issues before submitting."],
  wa_disconnected: ["حساب واتساب غير متصل. أعد ربطه من الإعدادات، صفحة واتساب.", "The WhatsApp account isn't connected. Reconnect it first."],
  wa_not_granted: ["لم تمنح Meta المنصةَ صلاحية هذا الحساب. أعد الربط ووافق على كل الصلاحيات المطلوبة.", "Meta didn't grant access to this account. Connect again and accept all requested permissions."],
  wa_linked_elsewhere: ["هذا الحساب مرتبط بجهة أخرى في المنصة. افصله هناك أولاً.", "This account is linked to another organization here. Disconnect it there first."],
  wa_no_phone: ["لا يوجد رقم في هذا الحساب. أعد الربط وأضف رقماً.", "This account has no phone number. Connect again and add one."],
  wa_refresh_failed: ["تعذّر تحديث حالة الرقم من Meta. إن تكرر ذلك فأعد ربط الحساب.", "Couldn't refresh the number from Meta. If this repeats, reconnect the account."],
  wa_register_failed: ["رفضت Meta تفعيل الرقم. إن كان التحقق بخطوتين مفعلاً عليه فأدخل رمزه.", "Meta rejected activation. If two-step verification is on, enter its PIN."],
  campaign_state: ["تغيّرت حالة الحملة. حدّث الصفحة لترى آخر وضع.", "The campaign's state has changed. Refresh to see the latest."],
  preflight_failed: ["لم تجتز الحملة الفحص. أصلح البنود المعلَّمة ثم أعد المحاولة.", "The campaign didn't pass the check. Fix the marked items and try again."],
  schedule_past: ["موعد الإرسال مضى أو قريب جداً. اختر وقتاً لاحقاً.", "That time is in the past or too close. Pick a later one."],
  tenant_daily: ["بلغ حسابك حد التعديلات لهذا اليوم. يتجدد عند 3 صباحاً بتوقيت الرياض.", "Your account has reached today's limit for changes. It renews at 3 am Riyadh time."],
  code_wait: ["رموز خاطئة كثيرة متتالية. انتظر ساعة على الأكثر ثم أعد المحاولة، وأرسلنا تنبيهاً إلى بريدك.", "Too many wrong codes in a row. Wait up to an hour, then try again. We sent an alert to your email."],
  platform_daily: ["بلغت المنصة سعتها لهذا اليوم. تتجدد عند 3 صباحاً بتوقيت الرياض.", "The platform has reached today's capacity. It renews at 3 am Riyadh time."],
  media_off: ["رفع الملفات غير متاح بعد. استخدم رسالة نصية.", "File uploads aren't available yet. Use a text message."],
  plan_contacts: ["بلغت حد جهات الاتصال في باقتك. احذف ما لا تحتاجه أو اختر باقة أكبر.", "You've reached your plan's contact limit. Remove some or choose a larger plan."],
  plan_numbers: ["بلغت حد أرقام واتساب في باقتك. اختر باقة أكبر لإضافة رقم آخر.", "You've reached your plan's number limit. Choose a larger plan to add one."],
  plan_storage: ["بلغت حد مساحة الملفات في باقتك. اختر باقة أكبر للمتابعة.", "You've reached your plan's storage limit. Choose a larger plan to continue."],
  plan_ai: ["استخدمت كل اقتراحات المساعد لهذا الشهر. يمكنك الكتابة بنفسك أو اختيار باقة أكبر.", "You've used this month's writing suggestions. Write it yourself or choose a larger plan."],
  ai_unavailable: ["مساعد الكتابة غير مفعّل على هذه المنصة.", "The writing assistant isn't enabled here."], ai_busy: ["المساعد مشغول الآن. أعد المحاولة بعد دقيقة، ولم تُحسب هذه المحاولة.", "The assistant is busy. Try again in a minute; this attempt wasn't counted."],
  ai_failed: ["لم يصلنا اقتراح صالح. وضّح المناسبة والجمهور ثم أعد المحاولة.", "We didn't get a usable suggestion. Describe the occasion and audience, then try again."], ai_refused: ["لا يستطيع المساعد كتابة هذه الرسالة. عدّل الهدف، أو اكتبها بنفسك.", "The assistant can't write this one. Change the goal or write it yourself."],
  group_empty: ["لا يوجد مستلمون لحفظهم.", "There's nobody to save."],
  plan_users: ["بلغت عدد المستخدمين في باقتك، بما فيه الدعوات المعلّقة. اختر باقة أكبر لإضافة زميل.", "Your plan's seats are full, including pending invitations. Choose a larger plan to add someone."],
  invite_taken: ["لهذا البريد حساب في المنصة. استخدم بريداً آخر للدعوة.", "This email already has an account here. Invite a different address."],
  payments_unavailable: ["الدفع الإلكتروني غير متاح حالياً. تواصل مع الدعم.", "Online payment isn't available right now. Contact support."],
  payment_gateway: ["تعذّر الاتصال ببوابة الدفع. أعد المحاولة بعد قليل.", "Couldn't reach the payment gateway. Try again shortly."],
  already_paid: ["دفعت هذا الاشتراك للتو. حدّث الصفحة لتراه.", "You've just paid for this. Refresh to see it."],
  checkout_busy: ["توجد عملية دفع أخرى قيد الإنشاء لحسابك. أعد المحاولة بعد دقيقة.", "Another checkout is being created for your account. Try again in a minute."],
  price_changed: ["تغيّر المبلغ منذ عرضته. راجع السعر الجديد ثم أكمل.", "The amount has changed. Review the new price, then continue."],
  plan_unavailable: ["هذه الباقة غير متاحة للشراء. اختر باقة أخرى.", "This plan isn't available. Choose another."],
  subscription_queued: ["دفعت مدة قادمة بالفعل. يمكنك التجديد أو تغيير الباقة بعد أن تبدأ.", "You already have a paid period coming up. You can renew or switch once it starts."],
  credit_exceeds: ["رصيد باقتك الحالية أكبر من سعر هذه المدة. اختر الاشتراك السنوي.", "Your remaining credit is larger than this price. Choose yearly billing."],
  coupon_invalid: ["هذا الرمز غير صحيح أو أُوقف.", "This code isn't valid or was turned off."], coupon_used: ["استخدمت هذه القسيمة من قبل.", "You've already used this coupon."],
  coupon_not_started: ["لم يبدأ عرض هذه القسيمة بعد.", "This coupon isn't active yet."], coupon_expired: ["انتهت صلاحية هذه القسيمة.", "This coupon has expired."],
  coupon_exhausted: ["اكتمل عدد المستفيدين من هذه القسيمة.", "This coupon has reached its limit."], coupon_not_eligible: ["هذه القسيمة مخصصة لجهات محددة، وحسابك ليس منها.", "This coupon is reserved for specific organizations."],
  coupon_plan: ["لا تشمل هذه القسيمة الباقة المختارة.", "This coupon doesn't cover the selected plan."], coupon_min: ["قيمة هذه المدة أقل من الحد الأدنى للقسيمة.", "This price is below the coupon's minimum."],
  coupon_exists: ["يوجد رمز مطابق. اختر رمزاً آخر.", "This code already exists. Choose another."], own_account: ["لا يمكنك إيقاف حسابك أنت.", "You can't suspend your own account."],
  refund_invalid: ["المبلغ أكبر من المتبقي القابل للاسترداد، أو أن الطلب غير مدفوع.", "The amount exceeds what can be refunded, or the order isn't paid."],
  refund_unknown: ["لم نتلقَّ تأكيداً من بوابة الدفع. راجع العملية في لوحة Moyasar قبل المحاولة مرة أخرى.", "The gateway didn't confirm. Check the payment in Moyasar before trying again."],
};
const WITH_META: Record<string, T> = {
  wa_connect_failed: ["لم يكتمل الربط مع Meta. أعد المحاولة، وإن تكرر الخطأ فراجع السبب", "Connecting to Meta failed. Try again. Reason"],
  template_submit_failed: ["رفضت Meta استلام القالب", "Meta didn't accept the template"],
  refund_rejected: ["رفضت بوابة الدفع الاسترداد", "The gateway rejected the refund"],
  template_sync_failed: ["تعذّرت مزامنة القوالب من Meta", "Couldn't sync templates from Meta"],
};
export function errorText(i: I18n, e: unknown): string {
  const x = e as ApiError;
  const m = WITH_META[x.code];
  if (m) return `${i.L(...m)}: ${x.detail?.message || x.detail?.code || "—"}`;
  return i.L(...(ERR[x.code] ?? ERR.server_error!));
}

/** أسباب فشل الرسالة كما تعيدها Meta، بلغة يفهمها غير التقني. */
const META: Record<number, T> = {
  0: ["انتهت صلاحية الربط مع Meta", "The Meta connection expired"], 190: ["انتهت صلاحية الربط مع Meta", "The Meta connection expired"], 10: ["صلاحيات الربط غير كافية", "Missing Meta permissions"],
  4: ["ضغط مؤقت على خدمة Meta", "Temporary Meta rate limit"], 80007: ["ضغط مؤقت على حساب واتساب", "Temporary account rate limit"], 130429: ["تجاوز سرعة الإرسال المسموحة مؤقتاً", "Sending too fast"],
  368: ["قيّدت Meta الحساب لمخالفة السياسات", "Account restricted by Meta for policy"], 131031: ["قيّدت Meta الحساب", "Account locked by Meta"],
  130472: ["استُبعد المستلم ضمن تجربة من Meta", "Recipient is part of a Meta experiment"], 130403: ["حظر المستلم رقمك", "The recipient blocked your number"],
  131000: ["خطأ مؤقت لدى Meta", "Temporary Meta error"], 131026: ["الرقم ليس على واتساب أو لا يمكنه الاستلام", "Not on WhatsApp or can't receive messages"],
  131042: ["توجد مشكلة في وسيلة الدفع لدى Meta", "Problem with the payment method at Meta"], 131047: ["مضى أكثر من 24 ساعة على آخر رد من المستلم", "Over 24 hours since the last reply"],
  131048: ["قيّدت Meta الإرسال من الرقم لكثرة الحظر أو البلاغات", "Meta limited this number after blocks or reports"],
  131049: ["لم تسلّمها Meta حفاظاً على تجربة المستلم", "Meta held it back to protect the recipient's experience"], 131066: ["لم تسلّمها Meta حفاظاً على تجربة المستلم", "Meta held it back to protect the recipient's experience"],
  131050: ["أوقف المستلم الرسائل التسويقية", "The recipient stopped marketing messages"], 131056: ["رسائل كثيرة إلى المستلم نفسه", "Too many messages to this recipient"],
  132005: ["نص الرسالة أطول من حد Meta بسبب قيمة متغير طويلة", "The message is too long because of a long variable value"], 131008: ["قيمة ناقصة في بيانات المستلم", "A value is missing in this recipient's data"], 131009: ["قيمة غير مقبولة في بيانات المستلم", "A value in this recipient's data isn't accepted"],
  132000: ["عدد المتغيرات لا يطابق القالب", "Variables don't match the template"], 132001: ["القالب غير موجود أو غير معتمد", "Template missing or not approved"], 132012: ["صيغة المتغيرات لا تطابق القالب", "Variable format doesn't match"],
  132015: ["أوقفت Meta القالب مؤقتاً لانخفاض جودته", "Template paused by Meta for low quality"], 132016: ["عطّلت Meta القالب نهائياً", "Template disabled by Meta"], 133010: ["الرقم غير مفعّل للإرسال", "The number isn't registered"],
};
export const metaReason = (i: I18n, code: number | null, detail?: string | null) =>
  code !== null && META[code] ? i.L(...META[code]) : detail || i.L("سبب غير محدد من Meta", "Unspecified reason from Meta");

export function campaignReason(i: I18n, r: string | null): string | null {
  if (!r) return null;
  if (r.startsWith("meta:")) return metaReason(i, Number(r.slice(5)));
  const m: Record<string, T> = {
    user: ["أوقفتها أنت", "Paused by you"], queued: ["تنتظر انتهاء حملة أخرى على الرقم نفسه", "Waiting for another campaign on this number"],
    waiting_limit: ["بلغ الرقم حد Meta خلال 24 ساعة. تُستكمل تلقائياً عند توفر سعة", "Meta's 24-hour limit reached. It continues automatically when capacity frees up"],
    failure_rate: ["أوقفناها تلقائياً لأن نسبة الفشل تجاوزت 30%. راجع جودة القائمة قبل الاستكمال", "Stopped automatically: over 30% of messages failed. Review the list before resuming"],
    quality_red: ["انخفضت جودة الرقم لدى Meta", "The number's quality dropped at Meta"], template_not_approved: ["القالب لم يعد معتمداً لدى Meta", "The template is no longer approved"],
    media_missing: ["ملف الرسالة غير متاح", "The media file is missing"], wa_disconnected: ["حساب واتساب غير متصل", "WhatsApp is disconnected"], wa_needs_reauth: ["انتهت صلاحية الربط مع Meta. أعد الربط ثم استكمل", "The Meta connection expired. Reconnect, then resume"],
    wa_restricted: ["قيّدت Meta حساب واتساب", "Meta restricted the WhatsApp account"], tenant_suspended: ["الحساب موقوف", "The account is suspended"],
    schedule_failed: ["تعذّر إطلاقها في موعدها بسبب عطل. راجعها ثم أطلقها من جديد", "It couldn't launch on schedule because of an error. Review and launch again"],
    preflight_failed: ["لم تنطلق في موعدها لأنها لم تجتز الفحص. راجعها ثم أطلقها من جديد", "It didn't launch on schedule because the check failed. Review and launch again"],
  };
  return m[r] ? i.L(...m[r]) : null;
}

export const STATUS: Record<string, { t: T; tone: string }> = {
  draft: { t: ["مسودة", "Draft"], tone: "" }, scheduled: { t: ["مجدولة", "Scheduled"], tone: "brand-b" }, running: { t: ["قيد الإرسال", "Sending"], tone: "info live" },
  paused: { t: ["متوقفة", "Paused"], tone: "warn" }, completed: { t: ["اكتملت", "Completed"], tone: "good" }, cancelled: { t: ["ملغاة", "Cancelled"], tone: "" },
};
export const TPL_STATUS: Record<string, { t: T; tone: string }> = {
  DRAFT: { t: ["مسودة", "Draft"], tone: "" }, PENDING: { t: ["قيد مراجعة Meta", "In Meta review"], tone: "warn" }, IN_APPEAL: { t: ["قيد الاعتراض", "In appeal"], tone: "warn" },
  APPROVED: { t: ["معتمدة", "Approved"], tone: "good" }, REJECTED: { t: ["مرفوضة", "Rejected"], tone: "bad" }, PAUSED: { t: ["أوقفتها Meta", "Paused by Meta"], tone: "bad" }, DISABLED: { t: ["عطّلتها Meta", "Disabled by Meta"], tone: "bad" },
};
export const TPL_REASON: Record<string, T> = {
  ABUSIVE_CONTENT: ["محتوى مسيء", "Abusive content"], INCORRECT_CATEGORY: ["التصنيف لا يناسب المحتوى", "Wrong category"], INVALID_FORMAT: ["صيغة غير صحيحة", "Invalid format"],
  PROMOTIONAL: ["محتوى ترويجي لا يناسب التصنيف", "Promotional content"], SCAM: ["اشتبهت Meta بمحتوى احتيالي", "Flagged as scam"], TAG_CONTENT_MISMATCH: ["اللغة أو التصنيف لا يطابق النص", "Language or category mismatch"],
};
export const MSG_STATUS: Record<string, { t: T; tone: string }> = {
  pending: { t: ["قيد الانتظار", "Waiting"], tone: "" }, sending: { t: ["يُرسل الآن", "Sending"], tone: "" }, unknown: { t: ["غير مؤكدة", "Unconfirmed"], tone: "warn" },
  accepted: { t: ["مرسلة", "Sent"], tone: "brand-b" }, sent: { t: ["مرسلة", "Sent"], tone: "brand-b" }, delivered: { t: ["تم التسليم", "Delivered"], tone: "good" }, read: { t: ["مقروءة", "Read"], tone: "good" },
  failed: { t: ["فشلت", "Failed"], tone: "bad" }, skipped: { t: ["استُبعدت", "Skipped"], tone: "" }, cancelled: { t: ["ألغيت", "Cancelled"], tone: "" },
};

export function issueText(i: I18n, x: Issue): string {
  const m: Record<string, T> = {
    header_empty: ["اكتب نص العنوان أو احذف العنوان.", "Write the header text or remove the header."], header_one_var: ["العنوان يقبل متغيراً واحداً فقط.", "The header allows one variable only."],
    media_missing: ["ارفع الملف الذي سيظهر أعلى الرسالة.", "Upload the file shown above the message."], too_long: [`تجاوز النص الحد المسموح (${x.value} حرفاً).`, `The text is over the ${x.value}-character limit.`],
    body_empty: ["اكتب نص الرسالة.", "Write the message."], var_at_edge: ["لا تقبل Meta رسالة تبدأ أو تنتهي بمتغير. أضف كلمة قبله أو بعده.", "Meta rejects messages that start or end with a variable. Add a word around it."],
    vars_adjacent: ["ضع كلمة بين كل متغيرين متجاورين.", "Put a word between adjacent variables."], too_many_newlines: ["اترك سطراً فارغاً واحداً كحد أقصى بين الفقرات.", "Leave at most one blank line between paragraphs."],
    too_many_vars: [`الحد الأقصى ${x.value} متغيراً.`, `The limit is ${x.value} variables.`], var_name: [`اسم المتغير «${x.value}» غير مقبول. استخدم حروفاً إنجليزية صغيرة وأرقاماً و_ مثل event_name.`, `“${x.value}” isn't a valid variable name. Use lowercase English letters, digits and _.`],
    example_missing: [`أضف مثالاً للمتغير «${x.value}»؛ تحتاجه Meta للمراجعة.`, `Add an example for “${x.value}”; Meta needs it for review.`], footer_var: ["التذييل لا يقبل متغيرات.", "The footer can't contain variables."],
    too_many_buttons: ["عدد الأزرار أكبر من المسموح.", "Too many buttons."], button_text: [`نص الزر مطلوب ولا يتجاوز ${x.value} حرفاً.`, `Button text is required, up to ${x.value} characters.`],
    button_url: ["رابط الزر غير صحيح. يبدأ بـ https://", "The button link isn't valid. Start with https://"], button_phone: ["رقم هاتف الزر غير صحيح.", "The button phone number isn't valid."], button_duplicate: ["لا تكرر نص الزر نفسه.", "Buttons can't share the same text."],
  };
  return i.L(...(m[x.code] ?? [x.code, x.code]));
}

export function checkText(i: I18n, c: Check): { title: string; help?: string } {
  const v = typeof c.value === "number" ? i.n(c.value) : c.value;
  const m: Record<string, [ar: string, en: string, arHelp?: string, enHelp?: string]> = {
    number_ok: ["رقم واتساب متصل وجاهز", "WhatsApp number is ready"], number_missing: ["لم تختر رقم الإرسال", "No sending number selected"],
    number_disconnected: ["حساب واتساب غير متصل", "WhatsApp is disconnected", "أعد ربطه من الإعدادات، صفحة واتساب.", "Reconnect it from the WhatsApp page."], number_not_ready: ["الرقم غير مفعّل للإرسال بعد", "The number isn't active yet", "فعّله من الإعدادات، صفحة واتساب.", "Activate it from the WhatsApp page."],
    quality_red: ["جودة الرقم منخفضة لدى Meta", "Number quality is low", "الإرسال الآن قد يؤدي إلى تقييد الرقم. انتظر حتى تتحسن الجودة.", "Sending now may get the number restricted. Wait until it recovers."], quality_yellow: ["جودة الرقم متوسطة", "Number quality is medium", "أرسل لمن يتفاعل معك فقط وتجنّب التكرار.", "Send only to engaged people and avoid repetition."],
    template_ok: [`الرسالة معتمدة من Meta: ${v}`, `Message approved by Meta: ${v}`], template_missing: ["لم تختر رسالة", "No message selected"],
    template_not_approved: ["الرسالة غير معتمدة من Meta", "The message isn't approved by Meta", "تشترط Meta اعتماد الرسالة قبل إرسالها في حملة.", "Meta requires approval before a message can be used in a campaign."],
    template_unsupported: ["تحتوي هذه الرسالة على عناصر لا تدعمها المنصة بعد", "This message uses elements we don't support yet"], template_other_account: ["الرسالة معتمدة لحساب واتساب آخر", "The message belongs to another WhatsApp account", "اختر رسالة تخص الرقم المحدد.", "Pick a message for the selected number."],
    media_missing: ["ملف الرسالة غير مرفوع", "The media file is missing", "ارفعه في خطوة الرسالة.", "Upload it in the message step."],
    audience_empty: ["لم تختر أي مستلم", "No recipients selected"], none_eligible: ["لا أحد من المختارين يمكن مراسلته", "Nobody selected can be messaged", "كل المختارين بلا موافقة مسجلة أو في قائمة المنع.", "Everyone selected lacks recorded consent or is on the block list."],
    eligible: [`ستصل الحملة إلى ${typeof c.value === "number" ? i.count(c.value, ["لا أحد", "مستلم واحد", "مستلمَين", "# مستلمين", "# مستلماً", "# مستلم"], ["# recipient", "# recipients"]) : ""}`, `${typeof c.value === "number" ? recipientsEn(i, c.value) : ""} will receive this`],
    overlap: [`${v} مكرر بين المجموعات، وسيستلم رسالة واحدة`, `${v} duplicated across groups; each gets one message`],
    no_consent: [`${v} دون موافقة مسجلة، وسيُستبعدون`, `${v} without recorded consent will be excluded`, "سجّل مصدر موافقتهم في جهات الاتصال إن كانت متوفرة لديك.", "Record their consent source in Contacts if you have it."], suppressed: [`${v} في قائمة المنع، وسيُستبعدون`, `${v} on the block list will be excluded`],
    test_too_many: [`الحملة التجريبية لا تتجاوز ${v} مستلمين`, `Test campaigns are limited to ${v} recipients`, "قلّل المستلمين أو حوّلها إلى حملة فعلية.", "Reduce the recipients or switch to a live campaign."],
    var_unmapped: [`المتغير ${c.extra} غير مرتبط بأي بيانات`, `Variable ${c.extra} isn't linked to any data`, "اربطه في خطوة الرسالة.", "Link it in the message step."],
    too_long: [`نص الرسالة أطول من حد Meta لدى ${v} من المستلمين`, `The message is over Meta's length limit for ${v} recipients`, "تطول الرسالة بسبب قيمة متغير طويلة، ولن تصل إليهم. اختصر القيمة في بياناتهم أو اختر حقلاً أقصر.", "A long variable value makes it too long, so it won't reach them. Shorten the value or use another field."],
    var_missing: [`المتغير ${c.extra} فارغ لدى ${v} من المستلمين`, `Variable ${c.extra} is empty for ${v} recipients`, "أضف قيمة بديلة تظهر عند غياب البيانات.", "Add a fallback value for missing data."], vars_ok: ["كل المتغيرات مكتملة", "All variables are complete"],
    limit_ok: [c.value === -1 ? "رقمك بلا حد يومي لدى Meta" : `ضمن حد Meta: ${v} مستلم خلال 24 ساعة`, c.value === -1 ? "No daily limit at Meta" : `Within Meta's limit of ${v} recipients per 24 hours`],
    limit_exceeded: [`المتاح الآن ${v} من حد Meta البالغ ${i.n(Number(c.extra))} خلال 24 ساعة`, `${v} available of Meta's ${i.n(Number(c.extra))} per 24 hours`, "سيُرسل المتاح أولاً، ثم تُستكمل الحملة تلقائياً مع توفر السعة.", "We'll send what's available, then continue automatically."],
    number_busy: [`تُرسل الآن حملة أخرى على الرقم: ${c.extra}`, `Another campaign is sending on this number: ${c.extra}`, "ستبدأ هذه بعد انتهائها.", "This one starts when it finishes."],
    not_on_whatsapp: [`${v} لم تصلهم رسالة سابقة لأن أرقامهم ليست على واتساب`, `${v} previously failed because they aren't on WhatsApp`, "الأفضل حذفهم من القائمة: تكرار الإرسال إليهم يضر بجودة رقمك.", "Better to remove them: repeated attempts hurt your number's quality."],
    recent: [`${v} استلموا منك رسالة خلال آخر 24 ساعة`, `${v} received a message from you in the last 24 hours`, "الرسائل المتقاربة تزيد الحظر. فكّر في تأجيل الحملة.", "Frequent messages lead to blocks. Consider waiting."],
    quiet_hours: ["موعد الإرسال في وقت متأخر", "This sends during quiet hours", "بين العاشرة مساءً والثامنة صباحاً بتوقيت الحملة. الإرسال نهاراً أنسب للمستلمين.", "Between 10 PM and 8 AM in the campaign's time zone. Daytime suits recipients better."],
    schedule_overlap: [`حملة أخرى مجدولة على الرقم نفسه في وقت قريب: ${c.extra}`, `Another campaign is scheduled on this number around the same time: ${c.extra}`, "ستنطلقان واحدة بعد الأخرى.", "They'll run one after the other."],
    platform_daily: [`سعة المنصة المتبقية في ذلك اليوم ${v} رسالة`, `The platform can send ${v} more messages that day`, "قلّل عدد المستلمين أو اختر يوماً آخر. تتجدد السعة عند 3 صباحاً بتوقيت الرياض.", "Reduce the recipients or pick another day. Capacity renews at 3 am Riyadh time."],
    plan_messages: [`المتبقي في باقتك هذا الشهر ${v} رسالة`, `${v} messages left in your plan this month`, "قلّل عدد المستلمين أو اختر باقة أكبر.", "Reduce the recipients or choose a larger plan."],
    plan_campaigns: [`أطلقت ${v} حملة هذا الشهر، وهذا حد باقتك`, `You've launched ${v} campaigns this month, your plan's limit`, "اختر باقة أكبر أو انتظر بداية الشهر.", "Choose a larger plan or wait for next month."],
    plan_scheduling: ["الجدولة غير متاحة في باقتك", "Scheduling isn't included in your plan", "اختر الإرسال الآن أو باقة تشمل الجدولة.", "Send now, or choose a plan with scheduling."],
    plan_number: [`تسمح باقتك بالإرسال من ${v} رقم فقط`, `Your plan allows sending from ${v} number(s)`, "اختر رقمك الأقدم أو باقة أكبر.", "Use your oldest number or choose a larger plan."],
  };
  const x = m[c.code] ?? [c.code, c.code];
  return { title: i.L(x[0], x[1]), help: x[2] && i.L(x[2], x[3]!) };
}
const recipientsEn = (i: I18n, v: number) => `${i.n(v)} recipient${v === 1 ? "" : "s"}`;
export { formatPhone };

const N: Record<string, T> = { mada: ["مدى", "mada"], visa: ["فيزا", "Visa"], master: ["ماستركارد", "Mastercard"], amex: ["أمريكان إكسبرس", "Amex"], unionpay: ["يونيون باي", "UnionPay"], applepay: ["Apple Pay", "Apple Pay"], samsungpay: ["Samsung Pay", "Samsung Pay"], stcpay: ["STC Pay", "STC Pay"], card: ["بطاقة", "Card"] };
export const methodText = (i: I18n, m: string | null) => (m ? i.L(...(N[m] ?? [m, m])) : "—");
export const PAY_STATUS: Record<string, { t: T; tone: string }> = {
  pending: { t: ["بانتظار الدفع", "Awaiting payment"], tone: "warn" }, paid: { t: ["مدفوعة", "Paid"], tone: "good" }, failed: { t: ["مرفوضة", "Declined"], tone: "bad" }, refunded: { t: ["مستردة", "Refunded"], tone: "" }, voided: { t: ["ملغاة", "Voided"], tone: "" },
  cancelled: { t: ["ملغاة", "Cancelled"], tone: "" }, expired: { t: ["انتهت مهلتها", "Expired"], tone: "" },
};
export const SUB_STATE: Record<string, { t: T; tone: string }> = { free: { t: ["مجاني", "Free"], tone: "" }, active: { t: ["سارٍ", "Active"], tone: "good" }, grace: { t: ["في المهلة", "Grace period"], tone: "warn" }, expired: { t: ["منتهٍ", "Expired"], tone: "bad" }, suspended: { t: ["موقوف", "Suspended"], tone: "bad" } };
