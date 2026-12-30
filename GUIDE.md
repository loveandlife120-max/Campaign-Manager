# دليل الخطوات | Step-by-step guide: Campaign Manager

كل قسم هنا ليه اسم ثابت. دوّر عليه في الفهرس ونفّذ الخطوات بالترتيب.

Every section has a fixed name. Find it in the contents and follow the steps in order.

## الفهرس | Contents

- [نشر البرنامج على GitHub Pages | Publish the app on GitHub Pages](#publish)
- [تحديث ملفات البرنامج بعد أي تعديل | Update the app files after a change](#update)
- [تثبيت البرنامج كتطبيق | Install the app](#install)
- [نقل البيانات بين جهازين | Move data between two devices](#devices)
- [تسجيل تطبيق في Microsoft (مرة واحدة لـ OneDrive وOutlook) | Register an app with Microsoft (once, for OneDrive and Outlook)](#ms-register)
- [ربط OneDrive | Connect OneDrive](#onedrive)
- [OneDrive بحساب Gmail | OneDrive with a Gmail address](#onedrive-gmail)
- [ربط Outlook (Microsoft) للإرسال المباشر | Connect Outlook (Microsoft) for direct sending](#outlook)
- [ربط Gmail للإرسال المباشر | Connect Gmail for direct sending](#gmail)
- [إضافة dropdown list لخانة | Add a dropdown list to a field](#dropdown)
- [تقرير Summary (أسبوعي وشهري) | Summary report (weekly and monthly)](#summary)
- [إرسال خانات من الجدول لملاحظة | Send table cells to a note](#to-note)
- [مشاكل شائعة وحلها | Common problems and fixes](#problems)

<a id="publish"></a>
## نشر البرنامج على GitHub Pages | Publish the app on GitHub Pages

### العربية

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

### English

You only do this once.

1. Go to github.com and sign in.
2. Click the + sign at the top right, then New repository.
3. Type a name, for example `campaign-manager-pwa`, choose Public, and click Create repository.
4. Click the link uploading an existing file.
5. Unzip the zip file, select all the files inside, and drag them onto the page. Upload the files, not the folder.
6. Wait until all the names appear, then click Commit changes.
7. In the repository click Settings, then Pages in the left menu.
8. Under Branch choose main and the folder `/ (root)`, then click Save.
9. Wait a minute or two and refresh. The link appears at the top. It looks like `https://yourname.github.io/campaign-manager-pwa/`.

You will need this address later for the Google and Microsoft setup.

<a id="update"></a>
## تحديث ملفات البرنامج بعد أي تعديل | Update the app files after a change

### العربية

1. افتح الريبو على GitHub.
2. ادخل على الملف اللي اتغير، مثلا `app.js`.
3. اضغط أيقونة القلم ✎ فوق على اليمين.
4. اضغط Ctrl+A عشان تحدد النص القديم كله، وامسحه.
5. الصق المحتوى الجديد من الملف اللي نزّلته.
6. اضغط Commit changes، وبعدين Commit changes تاني في النافذة اللي تظهر.
7. افتح الموقع واضغط Ctrl+Shift+R. لو البرنامج متسطّب كتطبيق، اقفله وافتحه مرتين.

طريقة تانية: من الريبو اضغط Add file ثم Upload files، واسحب الملف بنفس اسمه. الملف القديم بيتبدل.

ملحوظة: ملف `sw.js` بيتغير مع كل تحديث، فارفعه دايما مع الباقي. من غيره المتصفح ممكن يفضل يعرض النسخة القديمة.

### English

1. Open the repository on GitHub.
2. Open the file that changed, for example `app.js`.
3. Click the pencil icon ✎ at the top right.
4. Press Ctrl+A to select all the old text, and delete it.
5. Paste the new content from the file you downloaded.
6. Click Commit changes, then Commit changes again in the window that appears.
7. Open the site and press Ctrl+Shift+R. If the app is installed, close it and open it twice.

Another way: in the repository click Add file, then Upload files, and drag the file with the same name. The old file is replaced.

Note: `sw.js` changes with every update, so always upload it with the others. Without it the browser may keep showing the old version.

<a id="install"></a>
## تثبيت البرنامج كتطبيق | Install the app

### العربية

- كروم أو إيدج على الكمبيوتر: اضغط أيقونة Install في شريط العنوان، أو افتح القايمة ⋮ وادور على Install.
- أندرويد (كروم): القايمة ⋮ ثم Add to Home screen أو Install app.
- آيفون (سفاري): زرار المشاركة ثم Add to Home Screen.
- لو غيّرت الأيقونة: امسح التطبيق وسطّبه من الأول.
- السهم الصغير على اختصار ويندوز: ثبّت التطبيق في شريط المهام (Pin to taskbar) أو في Start. الأيقونة هناك بتظهر من غير سهم.

### English

- Chrome or Edge on a computer: click the Install icon in the address bar, or open the ⋮ menu and look for Install.
- Android (Chrome): ⋮ menu, then Add to Home screen or Install app.
- iPhone (Safari): Share button, then Add to Home Screen.
- If you changed the icon: uninstall the app and install it again.
- The small arrow on a Windows shortcut: pin the app to the taskbar (Pin to taskbar) or to Start. The icon there has no arrow.

<a id="devices"></a>
## نقل البيانات بين جهازين | Move data between two devices

### العربية

البيانات متخزنة في المتصفح على كل جهاز. الطريقة دي بتنقلها من غير ما تمسح حاجة من الجهاز التاني.

1. على الجهاز الأول اضغط 💾 Save / Share.
2. اختار Share or save as a file. على الموبايل اختار واتساب أو إيميل. على الكمبيوتر الملف بينزل في Downloads، ابعته لنفسك.
3. على الجهاز التاني افتح البرنامج واضغط 📂 Open.
4. اختار ملف `campaign-backup-التاريخ.json`.

الدمج بيضيف الناقص بس: الأنواع والقوائم والأعمدة والسجلات والملاحظات. اللي مكتوب عندك قبل كده مش بيتغير.

اعمل نسخة احتياطية كل فترة. لو مسحت بيانات المتصفح من غير نسخة، البيانات بتروح.

### English

Data is stored in the browser on each device. This method moves it without deleting anything on the other device.

1. On the first device click 💾 Save / Share.
2. Choose Share or save as a file. On a phone pick WhatsApp or email. On a computer the file goes to Downloads, so send it to yourself.
3. On the second device open the app and click 📂 Open.
4. Choose the file `campaign-backup-DATE.json`.

The merge only adds what is missing: types, lists, columns, records and notes. What you already have is not changed.

Make a backup from time to time. If you clear the browser data without a backup, the data is gone.

<a id="ms-register"></a>
## تسجيل تطبيق في Microsoft (مرة واحدة لـ OneDrive وOutlook) | Register an app with Microsoft (once, for OneDrive and Outlook)

### العربية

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

### English

This registration covers OneDrive and email together. Registering the app is free.

1. Open entra.microsoft.com and sign in with a Microsoft account. If it asks you to create a free Azure account, create one.
2. From the menu choose Identity, then Applications, then App registrations, and click New registration.
3. In Name type `Campaign Manager`.
4. Under Supported account types, if your account is personal (outlook.com or hotmail.com) choose Accounts in any organizational directory and personal Microsoft accounts.
5. Leave Redirect URI empty and click Register.
6. On the Overview page copy the Application (client) ID.
7. In the left menu click Authentication, then Add a platform, and choose Single-page application.
8. In Redirect URIs paste your site address exactly. The easiest way is to copy it from the app: Settings, then Cloud and email, and use the Copy button. Click Configure.
9. In the app open Settings, then Cloud and email, paste the ID in Application (client) ID, choose the Account type, and click Save.

You must choose Single-page application. If you choose Web you will get an error when connecting.

<a id="onedrive"></a>
## ربط OneDrive | Connect OneDrive

### العربية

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

### English

Finish the section Register an app with Microsoft first.

1. Open Settings, then Cloud and email.
2. In Account type choose Personal account if your account is outlook, hotmail or live, or Work or school account for a work or school account. Click Save and open the window again.
3. Click Connect.
4. Sign in on the Microsoft page and approve the permissions.
5. You return to the app. Type the app password and you will see the message Connected to your Microsoft account.
6. Try it: 💾 Save / Share, then Upload to OneDrive.

Where the files go: with a personal account they are in OneDrive, then Apps, then the name of the app you registered. With a work account they are in a folder called `CampaignManager`. The app creates one file with today's date and one called `campaign-latest.json`.

On another device: use the same Client ID, click Connect with the same account, then Save / Share and Merge the latest backup from OneDrive.

The sign-in lasts about 24 hours. After that open Cloud and email and click Reconnect.

<a id="onedrive-gmail"></a>
## OneDrive بحساب Gmail | OneDrive with a Gmail address

### العربية

لو الـ OneDrive بتاعك معمول بعنوان Gmail، يبقى ده حساب مايكروسوفت شخصي واسم الدخول بتاعه عنوان Gmail. الخطوات هي نفسها بتاعة ربط OneDrive، مع الملاحظات دي.

- في Account type اختار Personal account.
- في صفحة مايكروسوفت اكتب عنوان Gmail وكلمة سر مايكروسوفت. كلمة سر Google مش هتشتغل هنا.
- لو لسه معندكش حساب مايكروسوفت بالعنوان ده، اعمله من account.microsoft.com، واختار إنك تستخدم عنوان إيميل موجود.
- لو العنوان ليه حسابين (شخصي وشغل)، هتظهر رسالة تسألك. اختار Personal account.

الإيميل: حساب مايكروسوفت بعنوان Gmail مفيهوش صندوق بريد Outlook. لو جربت Send by email بوضع Microsoft هتظهر رسالة MailboxNotEnabledForRESTAPI. استخدم قسم ربط Gmail للإرسال، أو اعمل عنوان @outlook.com مجاني. الإعداد الجاهز:

1. OneDrive: Account type = Personal account، وسجل دخول بعنوان Gmail وكلمة سر مايكروسوفت.
2. الإيميل: في Send email directly with اختار Google (Gmail).
3. سيب Also let the app send email from my Microsoft account من غير علامة.
4. اعمل Connect Gmail من Gmail setup.

### English

If your OneDrive was created with a Gmail address, it is a personal Microsoft account whose sign-in name is that Gmail address. The steps are the same as Connect OneDrive, with these notes.

- In Account type choose Personal account.
- On the Microsoft page type your Gmail address and your Microsoft password. Your Google password does not work here.
- If you do not have a Microsoft account with this address yet, create one at account.microsoft.com and choose to use an existing email address.
- If the address has two accounts (personal and work), a message asks which one. Choose Personal account.

Email: a Microsoft account made with a Gmail address has no Outlook mailbox. If you try Send by email in Microsoft mode you get the message MailboxNotEnabledForRESTAPI. Use the section Connect Gmail for direct sending, or create a free @outlook.com address. The ready setup:

1. OneDrive: Account type = Personal account, and sign in with the Gmail address and your Microsoft password.
2. Email: in Send email directly with choose Google (Gmail).
3. Leave Also let the app send email from my Microsoft account unticked.
4. Click Connect Gmail in Gmail setup.

<a id="outlook"></a>
## ربط Outlook (Microsoft) للإرسال المباشر | Connect Outlook (Microsoft) for direct sending

### العربية

خلّص قسم تسجيل تطبيق في Microsoft الأول.

ملحوظة: لازم يكون عندك صندوق بريد Outlook، مثلا عنوان @outlook.com أو Microsoft 365. حساب مايكروسوفت المعمول بعنوان Gmail مفيهوش صندوق بريد، فاستخدم Gmail للإرسال.

1. افتح Settings ثم Cloud and email.
2. علّم على Also let the app send email from my Microsoft account.
3. في Send email directly with اختار Microsoft.
4. اكتب إيميل افتراضي لو عايز، واضغط Connect. لو كنت متصل قبل كده اضغط Reconnect.
5. وافق على الصلاحيات، ومنها إرسال الإيميل.
6. جرّب: 💾 Save / Share ثم Send by email، واكتب العنوان واضغط Send.

الإيميل بيتبعت من حسابك ويظهر في Sent. الحد الأقصى للنسخة 2.5 ميجا. لو حساب الشغل مانع صلاحية الإرسال، اطلب من مسؤول النظام يوافق عليها.

### English

Finish the section Register an app with Microsoft first.

Note: you need an Outlook mailbox, for example an @outlook.com or Microsoft 365 address. A Microsoft account made with a Gmail address has no mailbox, so use Gmail for sending.

1. Open Settings, then Cloud and email.
2. Tick Also let the app send email from my Microsoft account.
3. In Send email directly with choose Microsoft.
4. Type a default email if you like and click Connect. If you were connected before, click Reconnect.
5. Approve the permissions, including sending email.
6. Try it: 💾 Save / Share, then Send by email, type the address and click Send.

The email is sent from your account and shows in Sent. The backup limit is 2.5 MB. If your work account blocks the send permission, ask your administrator to approve it.

<a id="gmail"></a>
## ربط Gmail للإرسال المباشر | Connect Gmail for direct sending

### العربية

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

### English

You need a Gmail account and your GitHub Pages address. The address you use here has no repository name and no / at the end, for example `https://yourname.github.io`.

1. Open console.cloud.google.com and sign in with your Gmail account.
2. At the top click the project name, then New project, type `Campaign Manager` and click Create. Make sure it is the selected project.
3. From the ☰ menu choose APIs and Services, then Library, find Gmail API and click Enable.
4. From the ☰ menu open Google Auth platform. If it is your first time, click Get started.
5. Type an App name, for example Campaign Manager, and your email in User support email. In Audience choose External. Type your email in Contact information, accept the policy and click Create.
6. On the left open Audience, and under Test users click Add users, type your Gmail address and click Save.
7. Open Data Access and click Add or remove scopes. Add `https://www.googleapis.com/auth/gmail.send` and `https://www.googleapis.com/auth/userinfo.email`, then click Update and Save.
8. Open Clients and click Create client. For Application type choose Web application and type any name.
9. Under Authorized JavaScript origins click Add URI and paste your site address. In the app you find it in Settings, then Cloud and email, then Gmail setup, with a Copy button next to it. Click Create.
10. Copy the Client ID that appears.
11. In the app open Settings, then Cloud and email, choose Google (Gmail) in Send email directly with, and click Save.
12. Open Gmail setup, paste the Client ID and click Connect Gmail.
13. In the Google window choose your account. If you see the message Google hasn't verified this app, click Advanced, then Go to Campaign Manager, and approve.
14. Try it: 💾 Save / Share, then Send by email.

The project stays in Testing mode. The approval expires after 7 days, so you approve again about once a week. The permission the app gets is sending email only, not reading your messages.

After you close and reopen the app, a quick Google window appears before the first send.

<a id="dropdown"></a>
## إضافة dropdown list لخانة | Add a dropdown list to a field

### العربية

1. افتح القايمة واضغط ＋ Add.
2. تحت الخانة اللي عايزها علّم على Dropdown list for this field.
3. لو مربع الأسماء مش ظاهر اضغط ✎ Edit names. اكتب الأسماء، كل اسم في سطر.
4. اضغط Save. القايمة اتحفظت للخانة دي.
5. المرة الجاية اكتب أول حرف أو حرفين في الخانة، والأسماء المطابقة بتظهر. اختار بالماوس، أو بالأسهم وEnter.
6. لو الاسم مش موجود اختار ＋ Add "الاسم" to this list.

عشان القايمة تفتح بكل أسمائها أول ما تدوس على الخانة: Settings ثم Dropdown lists ثم Show all names when I click the field.

لتغيير نوع خانة (نص أو تاريخ أو dropdown): اضغط 🎨 جنب أزرار القوائم وروح Fields in the Add form.

### English

1. Open the list and click ＋ Add.
2. Under the field you want, tick Dropdown list for this field.
3. If the names box is not visible click ✎ Edit names. Type the names, one per line.
4. Click Save. The list is now saved for that field.
5. Next time type the first one or two letters in the field and the matching names appear. Choose with the mouse, or with the arrows and Enter.
6. If the name is not there choose ＋ Add "name" to this list.

To make the list open with all its names as soon as you click the field: Settings, then Dropdown lists, then Show all names when I click the field.

To change a field type (text, date or dropdown): click 🎨 next to the list buttons and go to Fields in the Add form.

<a id="summary"></a>
## تقرير Summary (أسبوعي وشهري) | Summary report (weekly and monthly)

### العربية

1. افتح القايمة. لو عايز سجلات معينة اعمل بحث الأول، لأن التقرير بيحسب الظاهر في البحث.
2. اضغط 📊 Summary.
3. في Date column اختار عمود التاريخ.
4. في Group by اختار Day أو Week أو Month أو Year.
5. تحت Columns to add up علّم الأعمدة اللي عايز تجمعها.
6. في Show اختار كل عمود لوحده، أو كلهم مجمعين، أو الاتنين.
7. اضغط Chart لو عايز رسم بياني، وSave image لحفظه. Excel وCopy للتصدير.

الأسبوع بيبدأ يوم الاتنين، وبيبدأ من جديد في أول كل شهر. فإجمالي الشهر دايما يساوي مجموع أسابيعه.

### English

1. Open the list. If you want specific records, search first, because the report uses what the search shows.
2. Click 📊 Summary.
3. In Date column choose the date column.
4. In Group by choose Day, Week, Month or Year.
5. Under Columns to add up tick the columns you want to add.
6. In Show choose each column separately, all combined, or both.
7. Click Chart for a chart and Save image to save it. Use Excel or Copy to export.

The week starts on Monday and starts again on the 1st of each month. So the month total always equals the sum of its weeks.

<a id="to-note"></a>
## إرسال خانات من الجدول لملاحظة | Send table cells to a note

### العربية

1. اضغط على خانة واسحب بالماوس لتحديد الخانات. Ctrl+A بيحدد الجدول كله.
2. اضغط كليك يمين واختار Send to note، أو اضغط زرار 📤 To note.
3. اختار الملاحظة من القايمة، أو ＋ New note لملاحظة جديدة.
4. لو عايز أسماء الأعمدة فوق الكلام علّم على Include column titles.

الكلام بيتضاف تحت اللي مكتوب في الملاحظة. النافذة العايمة بتتحرك بالسحب من شريطها، وتقدر توقفها من Settings ثم Floating notes window.

### English

1. Click a cell and drag with the mouse to select cells. Ctrl+A selects the whole table.
2. Right-click and choose Send to note, or click the 📤 To note button.
3. Pick the note from the list, or ＋ New note for a new one.
4. If you want the column names above the text, tick Include column titles.

The text is added below what is already in the note. The floating window moves when you drag its top bar, and you can turn it off in Settings, then Floating notes window.

<a id="problems"></a>
## مشاكل شائعة وحلها | Common problems and fixes

### العربية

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
- مايكروسوفت: رسالة MailboxNotEnabledForRESTAPI معناها إن الحساب مفيهوش صندوق بريد Outlook، زي حساب مايكروسوفت معمول بعنوان Gmail. استخدم Gmail setup للإيميل.

### English

- The app does not update after uploading a new file: press Ctrl+Shift+R. If it is installed as an app, close it and open it twice.
- Forgot the password: there is no way to recover it. Clear the site data in the browser settings and open the app again, then 📂 Open a backup. Without a backup the data is lost.
- Microsoft: a message with AADSTS50011 means the Redirect URI does not match the one in the app. Copy it from Cloud and email and paste it again in Authentication.
- Microsoft: a message with AADSTS9002326 means you registered the platform as Web instead of Single-page application. Remove it and add Single-page application.
- Microsoft: session expired: open Cloud and email and click Reconnect. The session lasts about 24 hours.
- Google: access_denied or 403 error: your email is not in Test users. Add it in Audience.
- Google: origin_mismatch error: the address in Authorized JavaScript origins is wrong. It must have no repository name and no / at the end.
- Google: the approval ended after a week: open Gmail setup and click Reconnect.
- The sign-in window does not appear: allow popups for the site in the browser.
- Direct email fails: if the backup is over 2.5 MB save it as a file or upload it to OneDrive.
- Microsoft: MailboxNotEnabledForRESTAPI means the account has no Outlook mailbox, for example a Microsoft account made with a Gmail address. Use Gmail setup for email instead.
