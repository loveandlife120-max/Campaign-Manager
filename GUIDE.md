# دليل الخطوات: Campaign Manager

كل قسم هنا ليه اسم ثابت. دوّر عليه في الفهرس ونفّذ الخطوات بالترتيب.

## الفهرس

- [نشر البرنامج على GitHub Pages](#publish)
- [تحديث ملفات البرنامج بعد أي تعديل](#update)
- [تثبيت البرنامج كتطبيق](#install)
- [نقل البيانات بين جهازين](#devices)
- [تسجيل تطبيق في Microsoft (مرة واحدة لـ OneDrive وOutlook)](#ms-register)
- [ربط OneDrive](#onedrive)
- [ربط Outlook (Microsoft) للإرسال المباشر](#outlook)
- [ربط Gmail للإرسال المباشر](#gmail)
- [إضافة dropdown list لخانة](#dropdown)
- [تقرير Summary (أسبوعي وشهري)](#summary)
- [إرسال خانات من الجدول لملاحظة](#to-note)
- [مشاكل شائعة وحلها](#problems)

<a id="publish"></a>
## نشر البرنامج على GitHub Pages

بتعمل الخطوات دي مرة واحدة.

1. ادخل على github.com وسجّل دخول.
2. اضغط علامة + فوق على اليمين، وبعدين New repository.
3. اكتب اسم الريبو، مثلا `campaign-manager-pwa`، واختار Public، واضغط Create repository.
4. اضغط الرابط uploading an existing file.
5. فك ضغط ملف الـ zip، وحدد كل الملفات اللي جواه، واسحبها على الصفحة. ارفع الملفات نفسها مش الفولدر.
6. استنى لحد ما الأسماء تظهر كلها، وبعدين اضغط Commit changes.
7. من الريبو اضغط Settings، وبعدين Pages من القايمة اللي على الشمال.
8. تحت Branch اختار main والفولدر `/ (root)`، واضغط Save.
9. استنى دقيقة أو اتنين وحدّث الصفحة. الرابط هيظهر فوق، وشكله `https://اسمك.github.io/campaign-manager-pwa/`.

العنوان ده هتحتاجه بعدين في الربط مع Google ومايكروسوفت.

<a id="update"></a>
## تحديث ملفات البرنامج بعد أي تعديل

1. افتح الريبو على GitHub.
2. ادخل على الملف اللي اتغير، مثلا `app.js`.
3. اضغط أيقونة القلم ✎ فوق على اليمين.
4. اضغط Ctrl+A عشان تحدد النص القديم كله، وامسحه.
5. الصق المحتوى الجديد من الملف اللي نزّلته.
6. اضغط Commit changes، وبعدين Commit changes تاني في النافذة اللي تظهر.
7. افتح الموقع واضغط Ctrl+Shift+R. لو البرنامج متسطّب كتطبيق، اقفله وافتحه مرتين.

طريقة تانية: من الريبو اضغط Add file ثم Upload files، واسحب الملف بنفس اسمه. الملف القديم بيتبدل.

ملحوظة: ملف `sw.js` بيتغير مع كل تحديث، فارفعه دايما مع الباقي. من غيره المتصفح ممكن يفضل يعرض النسخة القديمة.

<a id="install"></a>
## تثبيت البرنامج كتطبيق

- كروم أو إيدج على الكمبيوتر: اضغط أيقونة Install في شريط العنوان، أو افتح القايمة ⋮ وادور على Install.
- أندرويد (كروم): القايمة ⋮ ثم Add to Home screen أو Install app.
- آيفون (سفاري): زرار المشاركة ثم Add to Home Screen.
- لو غيّرت الأيقونة: امسح التطبيق وسطّبه من الأول.
- السهم الصغير على اختصار ويندوز: ثبّت التطبيق في شريط المهام (Pin to taskbar) أو في Start. الأيقونة هناك بتظهر من غير سهم.

<a id="devices"></a>
## نقل البيانات بين جهازين

البيانات متخزنة في المتصفح على كل جهاز. الطريقة دي بتنقلها من غير ما تمسح حاجة من الجهاز التاني.

1. على الجهاز الأول اضغط 💾 Save / Share.
2. اختار Share or save as a file. على الموبايل اختار واتساب أو إيميل. على الكمبيوتر الملف بينزل في Downloads، ابعته لنفسك.
3. على الجهاز التاني افتح البرنامج واضغط 📂 Open.
4. اختار ملف `campaign-backup-التاريخ.json`.

الدمج بيضيف الناقص بس: الأنواع والقوائم والأعمدة والسجلات والملاحظات. اللي مكتوب عندك قبل كده مش بيتغير.

اعمل نسخة احتياطية كل فترة. لو مسحت بيانات المتصفح من غير نسخة، البيانات بتروح.

<a id="ms-register"></a>
## تسجيل تطبيق في Microsoft (مرة واحدة لـ OneDrive وOutlook)

التسجيل ده بيخدم OneDrive والإيميل مع بعض، وتسجيل التطبيق نفسه مجاني.

1. افتح entra.microsoft.com وسجّل دخول بحساب مايكروسوفت. لو طلب منك تعمل حساب Azure مجاني، اعمله.
2. من القايمة اختار Identity ثم Applications ثم App registrations، واضغط New registration.
3. في Name اكتب `Campaign Manager`.
4. في Supported account types، لو حسابك شخصي (outlook.com أو hotmail.com) اختار Accounts in any organizational directory and personal Microsoft accounts.
5. سيب Redirect URI فاضي، واضغط Register.
6. في صفحة Overview انسخ Application (client) ID.
7. من القايمة اللي على الشمال اضغط Authentication، وبعدين Add a platform، واختار Single-page application.
8. في Redirect URIs الصق عنوان موقعك بالظبط. أسهل طريقة تنسخه من البرنامج: Settings ثم Cloud and email، وفيه زرار Copy. اضغط Configure.
9. في البرنامج افتح Settings ثم Cloud and email، والصق الـ ID في Application (client) ID، واختار Account type، واضغط Save.

لازم تختار Single-page application. لو اخترت Web هتظهر رسالة خطأ وقت الربط.

<a id="onedrive"></a>
## ربط OneDrive

خلّص قسم تسجيل تطبيق في Microsoft الأول.

1. افتح Settings ثم Cloud and email.
2. في Account type اختار Personal account لو حسابك outlook أو hotmail أو live، أو Work or school account لو حساب شغل أو مدرسة. اضغط Save وافتح النافذة تاني.
3. اضغط Connect.
4. سجّل دخول في صفحة مايكروسوفت ووافق على الصلاحيات.
5. هترجع للبرنامج. اكتب كلمة سر البرنامج، وهتلاقي رسالة Connected to your Microsoft account.
6. جرّب: 💾 Save / Share ثم Upload to OneDrive.

مكان الملفات: في الحساب الشخصي هتلاقيها في OneDrive ثم Apps ثم اسم التطبيق اللي سجلته. في حساب الشغل هتلاقيها في فولدر `CampaignManager`. بيتعمل ملف بتاريخ اليوم وملف اسمه `campaign-latest.json`.

على جهاز تاني: سجّل نفس الـ Client ID، واعمل Connect بنفس الحساب، وبعدين Save / Share ثم Merge the latest backup from OneDrive.

تسجيل الدخول بيفضل حوالي 24 ساعة. بعدها افتح Cloud and email واضغط Reconnect.

<a id="outlook"></a>
## ربط Outlook (Microsoft) للإرسال المباشر

خلّص قسم تسجيل تطبيق في Microsoft الأول.

1. افتح Settings ثم Cloud and email.
2. علّم على Also let the app send email from my Microsoft account.
3. في Send email directly with اختار Microsoft.
4. اكتب إيميل افتراضي لو عايز، واضغط Connect. لو كنت متصل قبل كده اضغط Reconnect.
5. وافق على الصلاحيات، ومنها إرسال الإيميل.
6. جرّب: 💾 Save / Share ثم Send by email، واكتب العنوان واضغط Send.

الإيميل بيتبعت من حسابك ويظهر في Sent. الحد الأقصى للنسخة 2.5 ميجا. لو حساب الشغل مانع صلاحية الإرسال، اطلب من مسؤول النظام يوافق عليها.

<a id="gmail"></a>
## ربط Gmail للإرسال المباشر

محتاج حساب Gmail وعنوان موقعك على GitHub Pages. العنوان اللي هتستخدمه هنا من غير اسم الريبو ومن غير / في الآخر، زي `https://اسمك.github.io`.

1. افتح console.cloud.google.com وسجّل دخول بحساب Gmail.
2. من اسم المشروع فوق اضغط New project، واكتب `Campaign Manager`، واضغط Create. اتأكد إنه المشروع المختار.
3. من القايمة ☰ اختار APIs and Services ثم Library، وادور على Gmail API واضغط Enable.
4. من القايمة ☰ افتح Google Auth platform. لو أول مرة، اضغط Get started.
5. اكتب App name، مثلا Campaign Manager، وإيميلك في User support email. في Audience اختار External. اكتب إيميلك في Contact information، ووافق على السياسة، واضغط Create.
6. من الشمال افتح Audience، وتحت Test users اضغط Add users، واكتب عنوان Gmail بتاعك، واضغط Save.
7. افتح Data Access، واضغط Add or remove scopes. ضيف `https://www.googleapis.com/auth/gmail.send` و `https://www.googleapis.com/auth/userinfo.email`، واضغط Update ثم Save.
8. افتح Clients واضغط Create client. في Application type اختار Web application، واكتب أي اسم.
9. تحت Authorized JavaScript origins اضغط Add URI والصق عنوان موقعك. في البرنامج هتلاقيه في Settings ثم Cloud and email ثم Gmail setup، وجنبه زرار Copy. اضغط Create.
10. انسخ الـ Client ID اللي ظهر.
11. في البرنامج افتح Settings ثم Cloud and email، واختار Google (Gmail) في Send email directly with، واضغط Save.
12. افتح Gmail setup والصق الـ Client ID، واضغط Connect Gmail.
13. في نافذة Google اختار حسابك. لو ظهرت رسالة Google hasn't verified this app، اضغط Advanced ثم Go to Campaign Manager، ووافق.
14. جرّب: 💾 Save / Share ثم Send by email.

المشروع بيفضل في وضع Testing. الموافقة بتخلص بعد 7 أيام، فهتوافق من جديد كل أسبوع تقريبا. الإذن اللي بياخده البرنامج هو إرسال إيميل بس، مش قراية الرسائل.

بعد ما تقفل البرنامج وتفتحه، هتظهر نافذة Google سريعة قبل أول إرسال.

<a id="dropdown"></a>
## إضافة dropdown list لخانة

1. افتح القايمة واضغط ＋ Add.
2. تحت الخانة اللي عايزها علّم على Dropdown list for this field.
3. لو مربع الأسماء مش ظاهر اضغط ✎ Edit names. اكتب الأسماء، كل اسم في سطر.
4. اضغط Save. القايمة اتحفظت للخانة دي.
5. المرة الجاية اكتب أول حرف أو حرفين في الخانة، والأسماء المطابقة بتظهر. اختار بالماوس، أو بالأسهم وEnter.
6. لو الاسم مش موجود اختار ＋ Add "الاسم" to this list.

عشان القايمة تفتح بكل أسمائها أول ما تدوس على الخانة: Settings ثم Dropdown lists ثم Show all names when I click the field.

لتغيير نوع خانة (نص أو تاريخ أو dropdown): اضغط 🎨 جنب أزرار القوائم وروح Fields in the Add form.

<a id="summary"></a>
## تقرير Summary (أسبوعي وشهري)

1. افتح القايمة. لو عايز سجلات معينة اعمل بحث الأول، لأن التقرير بيحسب الظاهر في البحث.
2. اضغط 📊 Summary.
3. في Date column اختار عمود التاريخ.
4. في Group by اختار Day أو Week أو Month أو Year.
5. تحت Columns to add up علّم الأعمدة اللي عايز تجمعها.
6. في Show اختار كل عمود لوحده، أو كلهم مجمعين، أو الاتنين.
7. اضغط Chart لو عايز رسم بياني، وSave image لحفظه. Excel وCopy للتصدير.

الأسبوع بيبدأ يوم الاتنين، وبيبدأ من جديد في أول كل شهر. فإجمالي الشهر دايما يساوي مجموع أسابيعه.

<a id="to-note"></a>
## إرسال خانات من الجدول لملاحظة

1. اضغط على خانة واسحب بالماوس لتحديد الخانات. Ctrl+A بيحدد الجدول كله.
2. اضغط كليك يمين واختار Send to note، أو اضغط زرار 📤 To note.
3. اختار الملاحظة من القايمة، أو ＋ New note لملاحظة جديدة.
4. لو عايز أسماء الأعمدة فوق الكلام علّم على Include column titles.

الكلام بيتضاف تحت اللي مكتوب في الملاحظة. النافذة العايمة بتتحرك بالسحب من شريطها، وتقدر توقفها من Settings ثم Floating notes window.

<a id="problems"></a>
## مشاكل شائعة وحلها

- البرنامج مش بيتحدث بعد رفع ملف جديد: اضغط Ctrl+Shift+R. لو متسطّب كتطبيق، اقفله وافتحه مرتين.
- نسيت كلمة السر: مفيش طريقة لاسترجاعها. الحل إنك تمسح بيانات الموقع من إعدادات المتصفح وتفتح البرنامج من جديد، وبعدين 📂 Open لنسخة احتياطية. من غير نسخة البيانات بتروح.
- مايكروسوفت: رسالة فيها AADSTS50011 معناها إن الـ Redirect URI مش زي اللي في البرنامج. انسخه من Cloud and email والصقه تاني في Authentication.
- مايكروسوفت: رسالة فيها AADSTS9002326 معناها إنك سجلت المنصة Web بدل Single-page application. شيلها وضيف Single-page application.
- مايكروسوفت: انتهت الجلسة: افتح Cloud and email واضغط Reconnect. الجلسة بتدوم حوالي 24 ساعة.
- Google: خطأ access_denied أو 403: إيميلك مش في Test users. ضيفه من Audience.
- Google: خطأ origin_mismatch: العنوان في Authorized JavaScript origins غلط. لازم يكون من غير اسم الريبو ومن غير / في الآخر.
- Google: الموافقة خلصت بعد أسبوع: افتح Gmail setup واضغط Reconnect.
- نافذة تسجيل الدخول مش بتظهر: اسمح للنوافذ المنبثقة (popups) للموقع في المتصفح.
- الإيميل المباشر بيفشل: لو النسخة أكتر من 2.5 ميجا احفظها كملف أو ارفعها على OneDrive.
