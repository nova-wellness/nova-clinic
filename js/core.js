/* Nova Clinic — core: state, storage, i18n, dates, router, auth */
window.NOVA = (function () {
  'use strict';
  var LS = 'nova.clinic.v1', SESS = 'nova.clinic.sess', SESS_HOURS = 8;
  var S = {
    data: null,
    ui: { route: { name: 'dash', params: [] }, pid: null, tab: 'overview', q: '', lang: 'ar',
          unlocked: false, pin: '', pinMode: 'enter', pinErr: '', draft: null, day: 0, share: null }
  };

  /* ---------- i18n ---------- */
  var D = {
    ar: {
      brand: 'نوفا كلينك', tagline: 'عيادة د. أمنية', nav_home: 'الرئيسية', nav_patients: 'المرضى',
      nav_follow: 'المتابعات', nav_templates: 'الخطط', nav_settings: 'الإعدادات',
      hello: 'أهلاً يا دكتورة', today_is: 'النهاردة', dashboard: 'لوحة اليوم', active: 'عملاء نشطين',
      overdue: 'متابعات متأخرة', due_week: 'متابعات هذا الأسبوع', new_meas: 'قياسات جديدة', needs_follow: 'محتاجين متابعة',
      recent_meas: 'آخر القياسات', inactive: 'من غير متابعة من ٣٠ يوم', quick: 'إجراءات سريعة',
      new_patient: 'مريض جديد', new_plan: 'خطة جديدة', view_all: 'الكل', no_data: 'مفيش بيانات لسه',
      patients: 'المرضى', search_ph: 'ابحث بالاسم أو الموبايل', add: 'إضافة', save: 'حفظ', cancel: 'إلغاء',
      delete: 'حذف', edit: 'تعديل', close: 'إغلاق', back: 'رجوع', confirm_del: 'متأكد من الحذف؟',
      saved: 'تم الحفظ', deleted: 'تم الحذف', copied: 'تم النسخ', name: 'الاسم', phone: 'الموبايل',
      age: 'السن', sex: 'النوع', female: 'أنثى', male: 'ذكر', height: 'الطول', date: 'التاريخ',
      notes: 'ملاحظات', goal: 'الهدف', target: 'الوزن المستهدف', start: 'البداية', duration: 'المدة',
      days: 'أيام', day: 'اليوم', week: 'الأسبوع', meal: 'وجبة', breakfast: 'فطار', snack: 'سناك',
      lunch: 'غدا', dinner: 'عشا', food: 'الطعام', portion: 'المقدار', substitute: 'البديل',
      add_item: 'صنف', add_meal: 'وجبة', add_day: 'يوم', plan: 'الخطة', plans: 'الخطط',
      overview: 'نظرة عامة', measurements: 'القياسات', follow_tab: 'المتابعة', weight: 'الوزن',
      body_fat: 'دهون الجسم', muscle: 'العضلات', visceral: 'الدهون الحشوية', water: 'المياه',
      bmr: 'الحرق الأساسي', waist: 'الوسط', hip: 'الأرداف', arm: 'الذراع', thigh: 'الفخذ',
      bmi: 'مؤشر كتلة الجسم', fat_mass: 'كتلة الدهون', lean_mass: 'الكتلة الخالية من الدهون',
      add_measurement: 'إضافة قياس', no_meas: 'مفيش قياسات مسجلة', delta: 'التغيير',
      report: 'تقرير', print: 'طباعة / PDF', next_visit: 'المتابعة الجاية', no_next: 'مفيش موعد محدد',
      follow_ups: 'المتابعات', add_followup: 'تسجيل متابعة', mark_done: 'تمت', mark_missed: 'متأخرة',
      planned: 'قادمة', done: 'تمت', missed: 'متأخرة', online: 'أونلاين', clinic: 'عيادة',
      medical: 'الملف الطبي', conditions: 'أمراض مزمنة', meds: 'أدوية ومكملات', allergies: 'حساسية',
      history: 'تاريخ مرضي', progress: 'التقدم', remaining: 'الباقي', to_target: 'للهدف', progress_to_target: 'التقدم للهدف',
      since_start: 'من أول قياس', kg: 'كجم', cm: 'سم', kcal: 'سعرة', years: 'سنة',
      meal_kcal: 'سعرات الوجبة', estimate: 'تقدير', protein: 'بروتين', carbs: 'كارب', fat: 'دهون',
      not_seen: 'آخر زيارة', never: 'لسه ماجاش', settings: 'الإعدادات', language: 'اللغة',
      pin: 'كود الدخول', change_pin: 'تغيير الكود', lock: 'قفل', backup: 'نسخة احتياطية',
      backup_hint: 'نزّلي نسخة من كل بيانات العيادة على جهازك', export: 'تنزيل نسخة',
      import: 'استرجاع نسخة', about: 'عن التطبيق', demo: 'بيانات تجريبية', load_demo: 'تحميل مثال',
      demo_note: '٣ مرضى كمثال تشوفيهم وتتعلمي على النظام. امسحيهم في أي وقت.',
      share_plan: 'رابط الخطة للعميل', share_hint: 'رابط يفتح الخطة لوحدها — ابعتيها للعميل على واتساب.',
      copy_link: 'نسخ الرابط', wa: 'واتساب', empty_patients: 'لسه مفيش مرضى',
      empty_patients_sub: 'ابدئي بإضافة أول مريض، وكل حاجة هتتبني على ملفه.', no_follow: 'مفيش متابعات مستحقة',
      templates: 'مكتبة الخطط', template_save: 'حفظ كقالب', template_applied: 'تم تطبيق القالب',
      apply: 'تطبيق', duplicate: 'نسخة', empty_templates: 'مفيش قوالب محفوظة',
      empty_templates_sub: 'احفظي أي خطة كقالب وطبقيها على أي مريض في ثانية.',
      new_plan_title: 'خطة غذائية', plan_name: 'اسم الخطة', start_date: 'تاريخ البداية',
      weeks: 'أسابيع', days_count: 'عدد الأيام', open_plan: 'فتح', no_plans: 'مفيش خطط للمريض ده',
      create_plan: 'عمل خطة', goal_loss: 'تخسيس الوزن', goal_gain: 'زيادة الوزن', goal_maintain: 'تثبيت الوزن',
      goal_health: 'صحة عامة', activity: 'النشاط', low: 'قليل', mid: 'متوسط', high: 'عالي',
      alerts: 'ملاحظات سريرية', ok: 'طبيعي', high: 'عالي', lowv: 'منخفض', target_reached: 'وصلت للهدف',
      of_target: 'من الهدف', confirm_unlock: 'إدخال الكود', wrong_pin: 'الكود غلط', set_pin: 'اختاري كود دخول',
      set_pin_sub: '٤ أرقام على الأقل. هتحتاجيه كل مرة تفتحي التطبيق.', repeat_pin: 'أعيدي الكود',
      pin_mismatch: 'الكودين مش زي بعض', unlock: 'دخول', install: 'تثبيت التطبيق',
      install_hint: 'من سفاري: مشاركة ← إضافة للشاشة الرئيسية', print_report: 'تقرير المريض',
      signed_by: 'د. أمنية — أخصائية تغذية علاجية', page_of: 'صفحة', generated: 'تاريخ التقرير',
      select_patient: 'اختاري المريض', no_items: 'مفيش أكل مضاف', add_first: 'أضيفي أول عنصر',
      del_plan: 'حذف الخطة', patient: 'المريض', report_note: 'هذا التقرير ملخص للمتابعة وليس تشخيصاً طبياً.',
      meas_count: 'قياس', plan_count: 'خطة', fu_count: 'متابعة', all_patients: 'كل المرضى',
      filter_due: 'المستحق', days_ago: 'يوم', due_today: 'النهاردة', tomorrow: 'بكرة',
      phone_hint: 'مثال: 01060713242', notes_ph: 'أي ملاحظات مهمة', import_done: 'تم استرجاع البيانات',
      import_bad: 'الملف مش صالح', no_pin_yet: 'لسه مفيش كود', sex_f: 'أنثى', sex_m: 'ذكر',
      level: 'نوع المتابعة', saved_plan: 'اتحفظت', unsaved: 'فيه تعديلات مش محفوظة', sure: 'تمام',
      measure_for: 'قياس بتاريخ', last_update: 'آخر تحديث', data_local: 'البيانات محفوظة على الجهاز ده',
      data_local_note: 'النسخة دي بتخزن على جهازك. نزّلي نسخة احتياطية بانتظام، وارجعيها على أي جهاز تاني.',
      restore_warn: 'الاسترجاع هيمسح البيانات الحالية ويحط مكانها اللي في الملف.', continue: 'متابعة',
      deleted_plan: 'اتمسحت الخطة', soon: 'قريب', items_n: 'صنف', target_line: 'الهدف', goal_prefix: 'الهدف: ',
      sub_code: 'كود الاشتراك', msgs: 'رسايل المريض', no_msgs: 'لسه مفيش رسايل', msg_ph: 'ردك على المريض', send: 'إرسال',
      code_made: 'الكود جاهز', code_kind_trial: 'تجربة يومين', code_kind_paid: 'اشتراك',
      code_days: 'المدة', code_copy: 'نسخ الكود', code_note: 'الكود ده هو اشتراك المريض. ابعتهوله، وهو بيدخل بيه من موبايله.',
      code_expired_note: 'لما ينتهي، البرنامج بيقوله كلمي د. أمنية',
      audit_title: 'سجل التغييرات', audit_none: 'مفيش تغييرات مسجلة لسه', audit_loading: 'بنحمّل السجل...',
      audit_more: 'الأحدث بس — السجل الكامل محفوظ', role_now: 'الدور الحالي', role_practitioner: 'أخصائية',
      role_patient: 'مريضة', role_switch: 'تبديل الدور', role_switched: 'اتغير الدور',
      team_title: 'الفريق', team_sub: 'مين شغال معاكي في العيادة', team_invite: 'دعوة شخص',
      team_loading: 'بنحمّل الفريق...', team_owner: 'صاحبة العيادة', team_you: 'إنتي',
      team_assigned: 'مرضى مخصصين', team_all: 'كل المرضى', team_last: 'آخر نشاط', team_never: 'لسه مبصمش',
      team_pick: 'تخصيص المرضى', team_remove: 'إزالة', team_removed: 'اتشال من العيادة',
      team_owner_only: 'الشاشة دي لصاحبة العيادة بس', team_off: 'سجلي دخول الأول',
      invite_title: 'دعوة للعيادة', invite_email: 'إيميل الشخص (اختياري)', invite_role: 'الدور',
      invite_make: 'اعملي لينك دعوة', invite_link: 'لينك الدعوة', invite_hint: 'ابعتي اللينك ده للشخص. صالح ٧ أيام ولمرة واحدة.',
      invite_copy: 'نسخ اللينك', invite_bad: 'مش قادرة أعمل دعوة',
      join_title: 'انضمام لعيادة', join_hint: 'اتدعيتي تنضمي لعيادة على نوفا. اعملي حسابك وبعدها هتنضمي تلقائي.',
      join_go: 'انضمي للعيادة', join_create: 'اعملي حساب وانضمي', join_note: 'لو عندك حساب، سجلي دخول وبعدها افتحي اللينك تاني.',
      join_ok: 'انضميتي للعيادة', join_bad: 'الدعوة مش صالحة أو استخدمت قبل كده', join_other: 'الدعوة دي لإيميل تاني',
      audit_all: 'كل السجل', audit_all_sub: 'كل التغييرات على بيانات العيادة', audit_any_patient: 'كل المرضى',
      apply: 'تطبيق', audit_exported: 'اتنزّل الملف', team_all_note: 'لو مختارتش ولا مريض، الشخص بيشوف كل العيادة.',
      account: 'الحساب', auth_on: 'مسجل دخول', auth_practitioner: 'أخصائية تغذية',
      auth_signin: 'تسجيل الدخول', auth_signup: 'حساب جديد', auth_email: 'الإيميل', auth_pass: 'الباسورد',
      auth_clinic: 'اسم العيادة', auth_go: 'دخول', auth_create: 'إنشاء الحساب',
      auth_in_hint: 'دخولي بإيميلك وباسوردك عشان بياناتك تتزامن على كل الأجهزة.',
      auth_up_hint: 'حساب واحد ليكي، وكل بيانات عيادتك بتبقى جواه لوحدها.',
      auth_new: 'معنديش حساب — أعمل واحد', auth_have: 'عندي حساب — أدخل',
      auth_local_note: 'بياناتك اللي على الجهاز ده مش هتضيع. أول ما تدخلي، بتروح لحسابك.',
      auth_confirm_sent: 'بعتنا إيميل تأكيد. افتحي اللينك اللي فيه وبعدها سجلي الدخول.',
      auth_bad: 'الإيميل أو الباسورد غلط', auth_not_confirmed: 'لازم تأكدي الإيميل الأول — بصي على صندوق الوارد.',
      auth_net: 'مفيش اتصال — جربي تاني', auth_out: 'تسجيل الخروج', auth_card_off: 'لسه مفيش حساب على الجهاز ده.',
      auth_welcome: 'أهلاً بيكي', auth_uploaded: 'بياناتك اتنقلت لحسابك',
      sync_title: 'المزامنة بين الأجهزة', sync_on_text: 'الموبايل والتابلت واللاب هيشوفوا نفس البيانات.',
      sync_off_text: 'شغّليها على جهاز، وبعدين اعملي كود صغير تكتبيه على الجهاز التاني.',
      sync_start: 'تشغيل المزامنة', sync_join: 'عندي كود', sync_connected: 'متصل',
      sync_last: 'آخر مزامنة', sync_code: 'كود ربط جهاز',
      sync_code_hint: 'كود لمرة واحدة، صالح ١٥ دقيقة. اكتبيه على الجهاز التاني في «عندي كود».',
      sync_code_once: 'الكود بيشتغل مرة واحدة وبس، وبعد كده مش ينفع تاني.',
      sync_devices: 'الأجهزة المرتبوطة', sync_this_device: 'الجهاز ده', sync_revoke: 'إلغاء الربط',
      sync_revoked: 'الجهاز اتشال', sync_never: 'لسه مزامنش',
      sync_need_pair: 'الربط على الجهاز ده خلص أو اتلغى. اعملي ربط تاني — بياناتك اللي على الجهاز زي ما هي ومش هتضيع.',
      sync_repair: 'ربط الجهاز تاني', sync_join_hint: 'اكتبي الكود اللي ظهر على الجهاز التاني.',
      sync_join_go: 'ربط', sync_code_used: 'الكود ده اتستخدم قبل كده — اعملي كود جديد',
      sync_code_expired: 'الكود خلص وقته — اعملي كود جديد', sync_on: 'المزامنة شغالة',
      sync_off: 'فك الربط من الجهاز ده', sync_done: 'تمت المزامنة', sync_offline: 'مفيش اتصال — هنزامن لما النت يرجع',
      sync_bad: 'الكود غلط', sync_joining: 'بنوصل...', sync_copy: 'نسخ الكود', sync_now: 'زامن دلوقتي',
      sync_paste: 'الصقي الكود هنا', sync_saved: 'الكود اتنسخ', templated: 'اتحفظ كقالب', no_phone: 'مفيش رقم', open: 'فتح'
    },
    en: {
      brand: 'Nova Clinic', tagline: "Dr. Omnia's practice", nav_home: 'Home', nav_patients: 'Patients',
      nav_follow: 'Follow-ups', nav_templates: 'Plans', nav_settings: 'Settings',
      hello: 'Hello, Doctor', today_is: 'Today', dashboard: 'Clinic dashboard', active: 'Active clients',
      overdue: 'Overdue follow-ups', due_week: 'Due this week', new_meas: 'New measurements', needs_follow: 'Needs follow-up',
      recent_meas: 'Recent measurements', inactive: 'Not seen in 30 days', quick: 'Quick actions',
      new_patient: 'New patient', new_plan: 'New plan', view_all: 'All', no_data: 'No data yet',
      patients: 'Patients', search_ph: 'Search by name or phone', add: 'Add', save: 'Save', cancel: 'Cancel',
      delete: 'Delete', edit: 'Edit', close: 'Close', back: 'Back', confirm_del: 'Delete this for good?',
      saved: 'Saved', deleted: 'Deleted', copied: 'Copied', name: 'Name', phone: 'Phone',
      age: 'Age', sex: 'Sex', female: 'Female', male: 'Male', height: 'Height', date: 'Date',
      notes: 'Notes', goal: 'Goal', target: 'Target weight', start: 'Start', duration: 'Duration',
      days: 'days', day: 'Day', week: 'Week', meal: 'Meal', breakfast: 'Breakfast', snack: 'Snack',
      lunch: 'Lunch', dinner: 'Dinner', food: 'Food', portion: 'Portion', substitute: 'Substitute',
      add_item: 'Food', add_meal: 'Meal', add_day: 'Day', plan: 'Plan', plans: 'Plans',
      overview: 'Overview', measurements: 'Measurements', follow_tab: 'Follow-up', weight: 'Weight',
      body_fat: 'Body fat', muscle: 'Muscle', visceral: 'Visceral fat', water: 'Water',
      bmr: 'BMR', waist: 'Waist', hip: 'Hip', arm: 'Arm', thigh: 'Thigh',
      bmi: 'BMI', fat_mass: 'Fat mass', lean_mass: 'Lean mass',
      add_measurement: 'Add measurement', no_meas: 'No measurements yet', delta: 'Change',
      report: 'Report', print: 'Print / PDF', next_visit: 'Next visit', no_next: 'No date set',
      follow_ups: 'Follow-ups', add_followup: 'Log follow-up', mark_done: 'Done', mark_missed: 'Missed',
      planned: 'Planned', done: 'Done', missed: 'Missed', online: 'Online', clinic: 'Clinic',
      medical: 'Medical file', conditions: 'Conditions', meds: 'Medications', allergies: 'Allergies',
      history: 'History', progress: 'Progress', remaining: 'Remaining', to_target: 'to target', progress_to_target: 'Progress to target',
      since_start: 'since first reading', kg: 'kg', cm: 'cm', kcal: 'kcal', years: 'y',
      meal_kcal: 'Meal calories', estimate: 'estimate', protein: 'protein', carbs: 'carbs', fat: 'fat',
      not_seen: 'Last seen', never: 'Never', settings: 'Settings', language: 'Language',
      pin: 'Access code', change_pin: 'Change code', lock: 'Lock', backup: 'Backup',
      backup_hint: 'Download a copy of all clinic data to your device', export: 'Download backup',
      import: 'Restore backup', about: 'About', demo: 'Sample data', load_demo: 'Load sample',
      demo_note: 'Three sample patients to explore the system. Delete them any time.',
      share_plan: 'Client plan link', share_hint: 'Opens just the plan. Send it to the client on WhatsApp.',
      copy_link: 'Copy link', wa: 'WhatsApp', empty_patients: 'No patients yet',
      empty_patients_sub: 'Add your first patient and everything builds from their file.', no_follow: 'Nothing due',
      templates: 'Plan library', template_save: 'Save as template', template_applied: 'Template applied',
      apply: 'Apply', duplicate: 'Duplicate', empty_templates: 'No saved templates',
      empty_templates_sub: 'Save any plan as a template and apply it to a patient in one tap.',
      new_plan_title: 'Nutrition plan', plan_name: 'Plan name', start_date: 'Start date',
      weeks: 'weeks', days_count: 'Days', open_plan: 'Open', no_plans: 'No plans for this patient',
      create_plan: 'Create plan', goal_loss: 'Weight loss', goal_gain: 'Weight gain', goal_maintain: 'Maintain',
      goal_health: 'General health', activity: 'Activity', low: 'Low', mid: 'Moderate', high: 'High',
      alerts: 'Clinical notes', ok: 'Normal', high: 'High', lowv: 'Low', target_reached: 'Target reached',
      of_target: 'of target', confirm_unlock: 'Enter code', wrong_pin: 'Wrong code', set_pin: 'Choose an access code',
      set_pin_sub: 'At least 4 digits. You will need it each time you open the app.', repeat_pin: 'Repeat the code',
      pin_mismatch: 'Codes do not match', unlock: 'Unlock', install: 'Install app',
      install_hint: 'On Safari: Share → Add to Home Screen', print_report: 'Patient report',
      signed_by: 'Dr. Omnia — Clinical nutritionist', page_of: 'Page', generated: 'Generated',
      select_patient: 'Choose patient', no_items: 'No food added', add_first: 'Add the first item',
      del_plan: 'Delete plan', patient: 'Patient', report_note: 'This report summarises follow-up; it is not a medical diagnosis.',
      meas_count: 'readings', plan_count: 'plans', fu_count: 'follow-ups', all_patients: 'All patients',
      filter_due: 'Due', days_ago: 'days ago', due_today: 'Today', tomorrow: 'Tomorrow',
      phone_hint: 'e.g. 01060713242', notes_ph: 'Anything worth remembering', import_done: 'Backup restored',
      import_bad: 'That file is not valid', no_pin_yet: 'No code set', sex_f: 'Female', sex_m: 'Male',
      level: 'Level', saved_plan: 'Saved', unsaved: 'Unsaved changes', sure: 'OK',
      measure_for: 'Reading dated', last_update: 'Updated', data_local: 'Data is stored on this device',
      data_local_note: 'This build stores data on your device. Download a backup regularly and restore it on another device.',
      restore_warn: 'Restoring replaces the current data with the file contents.', continue: 'Continue',
      deleted_plan: 'Plan deleted', soon: 'Soon', items_n: 'items', target_line: 'Target', goal_prefix: 'Goal: ',
      sub_code: 'Access code', msgs: 'Patient messages', no_msgs: 'No messages yet', msg_ph: 'Your reply', send: 'Send',
      code_made: 'Code ready', code_kind_trial: 'Two-day trial', code_kind_paid: 'Subscription',
      code_days: 'Duration', code_copy: 'Copy code', code_note: 'This code is the patient subscription. Send it to them; they sign in with it on their phone.',
      code_expired_note: 'When it ends the app tells them to talk to you',
      audit_title: 'Change history', audit_none: 'No changes recorded yet', audit_loading: 'Loading history...',
      audit_more: 'Newest only — the full log is kept', role_now: 'Active role', role_practitioner: 'Practitioner',
      role_patient: 'Patient', role_switch: 'Switch role', role_switched: 'Role switched',
      team_title: 'Team', team_sub: 'Who works with you in the clinic', team_invite: 'Invite a person',
      team_loading: 'Loading the team...', team_owner: 'Clinic owner', team_you: 'You',
      team_assigned: 'Assigned patients', team_all: 'All patients', team_last: 'Last activity', team_never: 'never',
      team_pick: 'Choose patients', team_remove: 'Remove', team_removed: 'Removed from the clinic',
      team_owner_only: 'This screen is for the clinic owner', team_off: 'Sign in first',
      invite_title: 'Invite to the clinic', invite_email: 'Their email (optional)', invite_role: 'Role',
      invite_make: 'Create invite link', invite_link: 'Invite link', invite_hint: 'Send this link to them. Valid 7 days, once.',
      invite_copy: 'Copy link', invite_bad: 'Could not create the invite',
      join_title: 'Join a clinic', join_hint: 'You were invited to a clinic on NOVA. Create your account and you join automatically.',
      join_go: 'Join the clinic', join_create: 'Create account and join', join_note: 'Already have an account? Sign in, then open the link again.',
      join_ok: 'You joined the clinic', join_bad: 'This invite is not valid or was already used', join_other: 'This invite is for another email',
      audit_all: 'Full history', audit_all_sub: 'Every change to the clinic data', audit_any_patient: 'All patients',
      apply: 'Apply', audit_exported: 'File downloaded', team_all_note: 'With no patients ticked, the person sees the whole clinic.',
      account: 'Account', auth_on: 'Signed in', auth_practitioner: 'Practitioner',
      auth_signin: 'Sign in', auth_signup: 'Create account', auth_email: 'Email', auth_pass: 'Password',
      auth_clinic: 'Clinic name', auth_go: 'Sign in', auth_create: 'Create account',
      auth_in_hint: 'Sign in with your email and password so your data follows you across devices.',
      auth_up_hint: 'One account for you, and your clinic data lives inside it on its own.',
      auth_new: 'No account yet — create one', auth_have: 'I already have an account',
      auth_local_note: 'The data on this device is not lost. The first time you sign in it goes into your account.',
      auth_confirm_sent: 'We sent a confirmation email. Open the link in it, then sign in.',
      auth_bad: 'Wrong email or password', auth_not_confirmed: 'Confirm your email first — check your inbox.',
      auth_net: 'No connection — try again', auth_out: 'Sign out', auth_card_off: 'No account on this device yet.',
      auth_welcome: 'Welcome', auth_uploaded: 'Your data moved into your account',
      sync_title: 'Sync between devices', sync_on_text: 'Your phone, tablet and laptop see the same data.',
      sync_off_text: 'Turn it on here, then make a short code and type it on the other device.',
      sync_start: 'Turn on sync', sync_join: 'I have a code', sync_connected: 'Connected',
      sync_last: 'Last sync', sync_code: 'Pair a device',
      sync_code_hint: 'One-time code, valid for 15 minutes. Type it on the other device under "I have a code".',
      sync_code_once: 'The code works once only, then it is dead.',
      sync_devices: 'Paired devices', sync_this_device: 'this device', sync_revoke: 'Revoke',
      sync_revoked: 'Device removed', sync_never: 'never synced',
      sync_need_pair: 'This device is no longer paired. Pair it again — the data on this device stays exactly as it is.',
      sync_repair: 'Pair this device again', sync_join_hint: 'Type the code shown on the other device.',
      sync_join_go: 'Pair', sync_code_used: 'That code was already used — make a new one',
      sync_code_expired: 'That code expired — make a new one', sync_on: 'Sync is on',
      sync_off: 'Disconnect this device', sync_done: 'Synced', sync_offline: 'Offline — will sync when the connection is back',
      sync_bad: 'Wrong code', sync_joining: 'Connecting...', sync_copy: 'Copy code', sync_now: 'Sync now',
      sync_paste: 'Paste the code here', sync_saved: 'Code copied', templated: 'Saved as template', no_phone: 'No phone', open: 'Open'
    }
  };
  function t(k) { var d = D[S.ui.lang] || D.ar; return (k in d) ? d[k] : (D.ar[k] || k); }
  function isRTL() { return S.ui.lang !== 'en'; }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function uid(p) { return (p || 'x') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : null; }
  function round1(n) { return Math.round(n * 10) / 10; }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function isoOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) { if (!s) return null; var p = String(s).split('-'); if (p.length < 3) return null; var d = new Date(+p[0], +p[1] - 1, +p[2]); return isNaN(d) ? null : d; }
  function fmtDate(s, opt) {
    var d = parseISO(s); if (!d) return '—';
    var loc = S.ui.lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn';
    var o = opt || { day: 'numeric', month: 'short' };
    try { return new Intl.DateTimeFormat(loc, o).format(d); } catch (e) { return s; }
  }
  function fmtLong(s) { return fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long' }); }
  function daysBetween(a, b) { var d1 = parseISO(a), d2 = parseISO(b); if (!d1 || !d2) return null; return Math.round((d2 - d1) / 86400000); }
  function todayLong() { var d = new Date(); var loc = S.ui.lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn'; try { return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch (e) { return todayISO(); } }
  function nf(n, d) { if (n == null || !isFinite(n)) return '—'; var v = d == null ? Math.round(n * 10) / 10 : n; return (Math.round(v * 10) / 10).toString(); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  var PL = {
    ar: { day: ['يوم', 'يومان', 'أيام', 'يوم'], patient: ['مريض', 'مريضان', 'مرضى', 'مريض'], meas: ['قياس', 'قياسان', 'قياسات', 'قياس'], plan: ['خطة', 'خطتان', 'خطط', 'خطة'], item: ['صنف', 'صنفان', 'أصناف', 'صنف'] },
    en: { day: ['day', 'days', 'days', 'days'], patient: ['patient', 'patients', 'patients', 'patients'], meas: ['reading', 'readings', 'readings', 'readings'], plan: ['plan', 'plans', 'plans', 'plans'], item: ['item', 'items', 'items', 'items'] }
  };
  function pl(n, kind) {
    n = Math.abs(Math.round(n || 0));
    var set = (PL[S.ui.lang] || PL.ar)[kind] || PL.ar.day;
    if (S.ui.lang === 'en') return n === 1 ? set[0] : set[1];
    if (n === 1) return set[0];
    if (n === 2) return set[1];
    if (n >= 3 && n <= 10) return set[2];
    return set[3];
  }

  /* ---------- storage ---------- */
  function defaults() {
    return { v: 1, profile: { name: 'د. أمنية', brand: 'NOVA', phone: '01060713242', lang: 'ar', pin: null, created: new Date().toISOString() },
      patients: [], templates: [] };
  }
  function load() {
    try { var raw = localStorage.getItem(LS); S.data = raw ? JSON.parse(raw) : defaults(); } catch (e) { S.data = defaults(); }
    if (!S.data || !S.data.patients) S.data = defaults();
    if (!S.data.profile) S.data.profile = defaults().profile;
    S.ui.lang = S.data.profile.lang || 'ar';
    return S.data;
  }
  function save() {
    try { S.data.savedAt = Date.now(); localStorage.setItem(LS, JSON.stringify(S.data)); return true; }
    catch (e) { toast((S.ui.lang === 'en' ? 'Storage is full' : 'مساحة التخزين امتلت')); return false; }
  }
  function sessionOK() {
    try { var s = JSON.parse(localStorage.getItem(SESS) || 'null'); return !!(s && s.until > Date.now()); } catch (e) { return false; }
  }
  function startSession() {
    S.ui.unlocked = true;
    try { localStorage.setItem(SESS, JSON.stringify({ until: Date.now() + SESS_HOURS * 3600000 })); } catch (e) {}
  }
  function endSession() { S.ui.unlocked = false; S.ui.pin = ''; try { localStorage.removeItem(SESS); } catch (e) {} }

  /* ---------- pin ---------- */
  function hashPin(pin, salt) {
    var txt = salt + ':' + pin;
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 5381; for (var i = 0; i < txt.length; i++) { h = ((h << 5) + h + txt.charCodeAt(i)) | 0; }
    return Promise.resolve('f' + (h >>> 0).toString(16));
  }
  function setPin(pin) {
    var salt = Math.random().toString(36).slice(2, 12);
    return hashPin(pin, salt).then(function (h) { S.data.profile.pin = { salt: salt, hash: h }; save(); return true; });
  }
  function checkPin(pin) {
    var p = S.data.profile.pin; if (!p) return Promise.resolve(false);
    return hashPin(pin, p.salt).then(function (h) { return h === p.hash; });
  }

  /* ---------- router ---------- */
  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
    if (!parts.length) return { name: S.data.profile.pin ? 'dash' : 'lock', params: [] };
    return { name: parts[0], params: parts.slice(1) };
  }
  function go(path) { if (('#' + path) === location.hash) { render(); } else { location.hash = path; } }
  function render() { if (window.NOVA_RENDER) window.NOVA_RENDER(); }

  /* ---------- toast ---------- */
  var toastT = null;
  function toast(msg) {
    var el = document.getElementById('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  /* ---------- derived ---------- */
  function patient(id) { return (S.data.patients || []).filter(function (p) { return p.id === id; })[0] || null; }
  function lastMeas(p) { var m = (p.measurements || []).slice().sort(function (a, b) { return (a.date < b.date ? -1 : 1); }); return m.length ? m[m.length - 1] : null; }
  function prevMeas(p) { var m = (p.measurements || []).slice().sort(function (a, b) { return (a.date < b.date ? -1 : 1); }); return m.length > 1 ? m[m.length - 2] : null; }
  function bmi(p) { var m = lastMeas(p); var h = num(p.height); if (!m || !h) return null; var v = num(m.w); if (!v) return null; return round1(v / Math.pow(h / 100, 2)); }
  function bmiCat(v) { if (v == null) return null; if (v < 18.5) return 'low'; if (v < 25) return 'ok'; if (v < 30) return 'high'; return 'vhigh'; }
  function startWeight(p) { var m = (p.measurements || []).slice().sort(function (a, b) { return (a.date < b.date ? -1 : 1); })[0]; return m ? num(m.w) : num(p.startWeight); }
  function targetProgress(p) {
    var sw = startWeight(p), tw = num(p.targetWeight), lw = lastMeas(p); var cw = lw ? num(lw.w) : sw;
    if (sw == null || tw == null || cw == null || sw === tw) return null;
    return clamp(Math.round(((sw - cw) / (sw - tw)) * 100), 0, 100);
  }
  function nextVisit(p) { return p.nextVisit || null; }
  function fuStatus(p) {
    var nv = nextVisit(p); if (!nv) return { state: 'none' };
    var d = daysBetween(todayISO(), nv);
    if (d == null) return { state: 'none' };
    if (d < 0) return { state: 'overdue', days: -d };
    if (d === 0) return { state: 'today', days: 0 };
    if (d <= 7) return { state: 'soon', days: d };
    return { state: 'later', days: d };
  }
  function lastSeen(p) {
    var dates = [].concat((p.measurements || []).map(function (m) { return m.date; }), (p.followups || []).map(function (f) { return f.date; }));
    dates = dates.filter(Boolean).sort(); return dates.length ? dates[dates.length - 1] : null;
  }

  return { S: S, D: D, t: t, isRTL: isRTL, esc: esc, uid: uid, num: num, round1: round1, todayISO: todayISO, isoOf: isoOf,
    parseISO: parseISO, fmtDate: fmtDate, fmtLong: fmtLong, daysBetween: daysBetween, todayLong: todayLong, nf: nf, clamp: clamp,
    load: load, save: save, defaults: defaults, sessionOK: sessionOK, startSession: startSession, endSession: endSession,
    setPin: setPin, checkPin: checkPin, parseHash: parseHash, go: go, render: render, toast: toast,
    patient: patient, lastMeas: lastMeas, prevMeas: prevMeas, bmi: bmi, bmiCat: bmiCat, startWeight: startWeight,
    targetProgress: targetProgress, fuStatus: fuStatus, lastSeen: lastSeen, pl: pl };
})();
