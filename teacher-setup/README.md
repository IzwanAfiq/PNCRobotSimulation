# Seeing your students' progress

The robot app runs entirely in each student's browser. To collect everyone's results in one place, you connect it to a Google Sheet that **you own**. The student app sends a short record each time a student runs a program (name, class, level, solved or not, stars, blocks used). Nothing else is collected.

Setup takes about 5 minutes and only has to be done once. Your DELIMa (`@moe-dl.edu.my`) Google account works, as does any Google account.

## 1. Create the sheet and script

1. Go to [sheets.new](https://sheets.new) to create a blank Google Sheet. Name it, for example, "Robot Lab Progress".
2. In the sheet, open **Extensions → Apps Script**.
3. Delete the code that is there, and paste in everything from [`Code.gs`](Code.gs).
4. On the line `const TEACHER_KEY = 'change-me';`, replace `change-me` with a password of your own. You type this into the dashboard to read results; students never need it.
5. Click **Save** (the disk icon).

## 2. Deploy it as a web app

1. Click **Deploy → New deployment**.
2. Click the gear next to "Select type" and choose **Web app**.
3. Set **Execute as: Me**, and **Who has access: Anyone**.
   (If your school account only offers "Anyone within …", students must be signed in to a school Google account in the same browser. "Anyone" is simplest.)
4. Click **Deploy**, then **Authorize access** and allow it. If Google warns that the app is unverified, click **Advanced → Go to … (unsafe)**: it is your own script.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`.

## 3. Connect the app

Choose one:

- **Easiest:** open the teacher dashboard (`teacher.html` on the site), paste the Web app URL and your teacher key, click **Load progress**, then click **Copy student link**. Give that link to students (Google Classroom, WhatsApp, a QR code). Opening it once sets up their browser.
- **Permanent:** on GitHub, edit `js/config.js` and paste the URL into `sheetUrl: ''`. Every student who opens the normal site is then connected, with no special link needed.

When a student first opens the connected app, it asks for their name and class. A small dot next to their name in the top bar turns green when their results have reached your sheet, and amber while results are waiting (for example, if the Wi-Fi drops; they are sent automatically later).

## Using the dashboard

- One row per student, one column per level. `★★★` means solved (best stars); `✗ 3` means tried 3 times and not solved yet. Hover over a cell to see the last mistake, such as "The robot hit a wall".
- A green dot shows who has been active in the last 10 minutes.
- Filter by class, search by name, sort by clicking a column heading, and **Download CSV** for your records.
- The page refreshes every 30 seconds while "Auto-refresh" is ticked.
- The raw data is always in the **Progress** tab of your Google Sheet. To start a new term, delete the rows (keep the header row).

## Good to know

- Students are grouped by name + class, so they can switch computers if they type the same name.
- A student with the same name in two different classes shows up as two rows.
- If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → Version: New version** so the URL stays the same.
