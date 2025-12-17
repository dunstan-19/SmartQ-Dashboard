
    import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
    import { getAuth } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js";
    import { getDatabase, ref } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-database.js";

    const firebaseConfig = {
      apiKey: "AIzaSyCpw4u_UYEgsiNEeSKT_Ph6rri17KXFoxg",
      authDomain: "login-firebase-4b400.firebaseapp.com",
      databaseURL: "https://login-firebase-4b400-default-rtdb.firebaseio.com",
      projectId: "login-firebase-4b400",
      storageBucket: "login-firebase-4b400.firebasestorage.app",
      messagingSenderId: "159166989308",
      appId: "1:159166989308:web:09e8dedd13dd84f1c7a879"
    };

    // Initialize Firebase
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const database = getDatabase(app);

    // Firebase Realtime DB references
    const dbRef = {
        departments: ref(database, 'ServiceQueues'),
        queueStatus: ref(database, 'QueueStatus'),
        notifications: ref(database, 'Notifications'),
        peakHours: ref(database, 'PeakHours'),
        reports: ref(database, 'Reports'),
        users: ref(database, 'Users')
    };

