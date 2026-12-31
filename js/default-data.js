/*==========================================================
PORTFOLIO DEFAULT DATA
Used as:
  1. Instant fallback before Supabase is configured or reachable.
  2. One-click initial seed data inside admin.html ("Sync Defaults to Supabase").
Tip: Use **text** inside paragraphs for bold highlights.
==========================================================*/

window.PORTFOLIO_DEFAULTS = {
    site: {
        name: "Vivek Sai Katuri",
        brandPrefix: "V",
        brandSuffix: "S",
        role: "Software Engineer · CSE (Data Science)",
        location: "Vijayawada, Andhra Pradesh, India",
        resumeUrl: "assets/resume/Vivek_Sai_Katuri_Resume.pdf",
        githubUrl: "https://github.com/KaturiVivekSai",
        linkedinUrl: "https://www.linkedin.com/in/vivek-sai-katuri-3129bb2b1/",
        email: "katuriviveksai@gmail.com",
        gmailUrl: "https://mail.google.com/mail/?view=cm&fs=1&to=katuriviveksai@gmail.com",
        phone: "+91 90142 85569",
        copyright: "© 2026 Vivek Sai Katuri. All Rights Reserved."
    },

    home: {
        tag: "SOFTWARE ENGINEER",
        greeting: "Hi, I'm",
        highlightName: "Vivek Sai Katuri",
        typingWords: [
            "Full Stack Developer",
            "Data Science Enthusiast",
            "Machine Learning Explorer",
            "Software Engineer"
        ],
        bio: "Passionate Software Engineer focused on building scalable applications, solving complex problems, and creating impactful software experiences through clean architecture and modern technologies.",
        featuredTag: "Portfolio Highlights",
        featuredHeading: "Featured Engineering Work",
        featuredSlugs: [
            "waymate",
            "stock-market-analytics",
            "smart-campus-navigator"
        ],
        techStackTag: "Tech Stack",
        techStackHeading: "Technologies I Work With",
        techStack: [
            "Python",
            "Java",
            "C",
            "SQL",
            "JavaScript",
            "React",
            "Node.js",
            "Express.js",
            "MySQL",
            "MongoDB",
            "Pandas",
            "Scikit-Learn"
        ],
        statsHeading: "Academic & Engineering Highlights",
        stats: [
            { value: "9.51", label: "CGPA" },
            { value: "4+", label: "Projects" },
            { value: "100+", label: "DSA Problems" }
        ],
        ctaHeading: "Interested in working together?",
        ctaSubtitle: "Let's build software that creates impact."
    },

    about: {
        avatarUrl: "assets/icons/favicon.png",
        profileName: "Vivek Sai Katuri",
        role: "Software Engineer · CSE (Data Science)",
        location: "Vijayawada, Andhra Pradesh, India",
        quickStats: [
            { value: "9.51", label: "B.Tech CGPA" },
            { value: "96.49%", label: "Diploma" },
            { value: "Rank 1", label: "College Topper" }
        ],
        tag: "ABOUT ME",
        heading: "Building software with",
        headingHighlight: "engineering and data",
        paragraphs: [
            "I am a Computer Science (Data Science) student graduating in 2028 with hands-on experience developing full-stack applications and backend services. Skilled in Java, Python, JavaScript, React, REST APIs, and database systems, I enjoy automating workflows and turning data into actionable insights.",
            "I focus on transforming ideas into working products through clean architecture, API integration, efficient algorithms, and user-focused design across real-world projects and hackathons."
        ],
        infoCards: [
            {
                icon: "ri-graduation-cap-line",
                title: "Education",
                text: "B.Tech CSE (Data Science) at Prasad V Potluri Siddhartha Institute of Technology (2025 – 2028)."
            },
            {
                icon: "ri-bar-chart-grouped-line",
                title: "Academic Standing",
                text: "Current B.Tech CGPA of **9.51 / 10** with strong performance across core CS and Data Science subjects."
            },
            {
                icon: "ri-medal-line",
                title: "Diploma Milestone",
                text: "Computer Engineering graduate with **96.49%** and College Rank 1 at Dhanekula Institute."
            },
            {
                icon: "ri-compass-3-line",
                title: "Focus Areas",
                text: "Full-Stack Web Development (React, Node.js, Express), Backend Services, REST APIs, and Data Engineering / ML."
            }
        ],
        pillars: [
            {
                icon: "ri-layout-masonry-line",
                title: "Clean Architecture",
                text: "Maintainable codebases designed for clarity, scalability, and long-term reliability."
            },
            {
                icon: "ri-line-chart-line",
                title: "Data-Driven Mindset",
                text: "Applying feature engineering, statistical thinking, and ML models to extract actionable insights."
            },
            {
                icon: "ri-team-line",
                title: "Continuous Growth",
                text: "Hands-on internship experience, hackathons, and consistent DSA & cloud learning."
            }
        ]
    },

    experience: {
        tag: "CAREER & INTERNSHIPS",
        heading: "Experience",
        items: [
            {
                id: "exp-edu-skills",
                date: "Jan 2026 – Mar 2026 (10 Weeks)",
                title: "Data Engineering Virtual Internship",
                company: "AICTE – EduSkills · Curriculum by AWS Academy",
                description: "Completed a 10-week virtual internship focused on cloud data engineering workflows, ETL pipeline concepts, structured data processing, and analytics using AWS Academy curriculum.",
                bullets: [
                    "Completed with Grade **O (Outstanding)** · Certificate ID: 473b9fa5e6edbf94561c",
                    "Explored end-to-end data ingestion, transformation, storage, and analytical querying workflows",
                    "Applied AWS Academy Data Engineering practices to real-world data pipeline architectures"
                ],
                certLabel: "Virtual Internship Certificate (AICTE – EduSkills)",
                certTitle: "Data Engineering Virtual Internship – AICTE EduSkills",
                certImg: "assets/certificate-images/virtual-internship-data-engineer.png",
                certPdf: "assets/certificates/Data%20Engineering%20Virtual%20Internship.pdf"
            },
            {
                id: "exp-hsn",
                date: "Nov 2024 – May 2025 (7 Months)",
                title: "Intern – Product Support (Content)",
                company: "HSN Software Technologies Pvt Ltd · Hyderabad",
                description: "Worked on digital content verification, data analysis, and quality assurance workflows, collaborating with development teams to validate content accuracy and support production-ready releases.",
                bullets: [
                    "Validated more than 1,000 digital content records through systematic verification, improving content quality and consistency",
                    "Managed and validated digital learning content using internal content management and developer support tools",
                    "Identified and resolved formatting, validation, and content issues through quality assurance processes",
                    "Collaborated with development teams to identify content validation issues and support production-ready releases"
                ],
                certLabel: "Internship Completion Certificate (HSN Software Technologies)",
                certTitle: "Internship Certificate – HSN Software Technologies Pvt Ltd",
                certImg: "assets/certificate-images/HSN-certificate-Katuri-Vivek-Sai.png",
                certPdf: "assets/certificates/HSN-certificate-Katuri-Vivek-Sai.pdf"
            }
        ]
    },

    skills: [
        {
            id: "programming",
            title: "Programming Languages",
            icon: "ri-code-s-slash-line",
            accent: "#3b82f6",
            summary: "Core languages used for backend development, data science pipelines, querying, and algorithmic problem solving.",
            items: [
                { name: "Python", short: "Python", icon: "ri-terminal-box-line", tag: "Backend & ML" },
                { name: "Java", short: "Java", icon: "ri-cup-line", tag: "Core & OOP" },
                { name: "C", short: "C", icon: "ri-braces-line", tag: "Systems" },
                { name: "SQL", short: "SQL", icon: "ri-table-line", tag: "Querying" }
            ]
        },
        {
            id: "web",
            title: "Web Technologies",
            icon: "ri-global-line",
            accent: "#06b6d4",
            summary: "Building responsive user interfaces, React applications, Node.js/Express backends, and RESTful APIs.",
            items: [
                { name: "HTML", short: "HTML", icon: "ri-html5-line", tag: "Semantic UI" },
                { name: "CSS", short: "CSS", icon: "ri-css3-line", tag: "Responsive" },
                { name: "JavaScript", short: "JavaScript", icon: "ri-javascript-line", tag: "ES6+" },
                { name: "React", short: "React", icon: "ri-reactjs-line", tag: "Frontend" },
                { name: "Express.js", short: "Express.js", icon: "ri-route-line", tag: "API Server" },
                { name: "Node.js", short: "Node.js", icon: "ri-nodejs-line", tag: "Runtime" },
                { name: "REST APIs", short: "REST APIs", icon: "ri-webhook-line", tag: "Integration" }
            ]
        },
        {
            id: "datascience",
            title: "Data Science & Analytics",
            icon: "ri-line-chart-line",
            accent: "#10b981",
            summary: "End-to-end data cleaning, preprocessing, exploratory analysis, statistical modeling, and machine learning.",
            items: [
                { name: "Pandas", short: "Pandas", icon: "ri-table-alt-line", tag: "DataFrames" },
                { name: "NumPy", short: "NumPy", icon: "ri-functions", tag: "Numerical" },
                { name: "Matplotlib", short: "Matplotlib", icon: "ri-bar-chart-2-line", tag: "Plotting" },
                { name: "Seaborn", short: "Seaborn", icon: "ri-pie-chart-2-line", tag: "Visuals" },
                { name: "Scikit-learn", short: "Scikit-learn", icon: "ri-robot-2-line", tag: "ML Models" },
                { name: "Data Cleaning", short: "Data Cleaning", icon: "ri-brush-3-line", tag: "Quality" },
                { name: "Data Preprocessing", short: "Preprocessing", icon: "ri-settings-4-line", tag: "Pipelines" },
                { name: "Exploratory Data Analysis (EDA)", short: "EDA", icon: "ri-search-eye-line", tag: "Insights" },
                { name: "Statistical Analysis", short: "Statistics", icon: "ri-pulse-line", tag: "Analytics" },
                { name: "Data Visualization", short: "Data Viz", icon: "ri-bar-chart-grouped-line", tag: "Storytelling" }
            ]
        },
        {
            id: "database",
            title: "Databases",
            icon: "ri-database-2-line",
            accent: "#8b5cf6",
            summary: "Designing relational and document-based schemas for reliable application data storage and retrieval.",
            items: [
                { name: "MySQL", short: "MySQL", icon: "ri-database-line", tag: "Relational" },
                { name: "MongoDB", short: "MongoDB", icon: "ri-leaf-line", tag: "NoSQL" }
            ]
        },
        {
            id: "core",
            title: "Core Concepts",
            icon: "ri-brain-line",
            accent: "#f59e0b",
            summary: "Software engineering lifecycle practices and computer science fundamentals for dependable systems.",
            items: [
                { name: "SDLC", short: "SDLC", icon: "ri-loop-right-line", tag: "Lifecycle" },
                { name: "Software Testing", short: "Testing", icon: "ri-bug-2-line", tag: "QA" },
                { name: "Debugging", short: "Debugging", icon: "ri-tools-line", tag: "Troubleshooting" },
                { name: "Data Structures & Algorithms", short: "DSA", icon: "ri-node-tree", tag: "Problem Solving" },
                { name: "Object-Oriented Programming", short: "OOP", icon: "ri-stack-line", tag: "Architecture" },
                { name: "Database Management Systems (DBMS)", short: "DBMS", icon: "ri-server-fill", tag: "Data Systems" },
                { name: "Operating Systems", short: "OS", icon: "ri-cpu-line", tag: "Systems" }
            ]
        },
        {
            id: "tools",
            title: "Developer Tools",
            icon: "ri-terminal-window-line",
            accent: "#ec4899",
            summary: "Daily environment for version control, notebook experimentation, coding, and REST API testing.",
            items: [
                { name: "Git", short: "Git", icon: "ri-git-branch-line", tag: "Version Control" },
                { name: "GitHub", short: "GitHub", icon: "ri-github-fill", tag: "Collaboration" },
                { name: "Jupyter Notebook", short: "Jupyter", icon: "ri-booklet-line", tag: "Data Science" },
                { name: "Google Colab", short: "Colab", icon: "ri-cloud-line", tag: "ML Notebooks" },
                { name: "Visual Studio Code", short: "VS Code", icon: "ri-code-box-line", tag: "IDE" },
                { name: "Postman", short: "Postman", icon: "ri-send-plane-line", tag: "API Testing" }
            ]
        }
    ],

    projects: [
        {
            slug: "waymate",
            caseStudyTag: "CASE STUDY · 1ST PRIZE FRONTEND HACKATHON",
            legacyPage: "waymate.html",
            badge: "1st Prize · Full Stack Web App",
            icon: "ri-roadster-line",
            title: "WayMate – Student Ride Sharing Platform",
            homeSummary: "1st Prize Hackathon-winning community mobility platform for student ride sharing and peer bike/scooter lending.",
            summary: "Student-focused community mobility platform connecting students for short-distance rides, empty seat sharing, and peer bike/scooter lending across hostel, PG, and campus communities.",
            tech: ["React", "JavaScript", "Node.js", "MongoDB", "REST APIs", "Postman"],
            detailTech: ["React", "JavaScript", "HTML", "CSS", "Node.js", "MongoDB", "json-server", "Postman"],
            githubUrl: "https://github.com/KaturiVivekSai/WayMate",
            liveUrl: "https://way-mate-olive.vercel.app",
            liveLabel: "View Live App",
            imageUrl: "",
            problem: "Students living in PGs, hostels, and nearby college communities frequently face friction and high costs for short-distance travel. Meanwhile, fellow students often commute with empty vehicle seats or keep unused bikes and scooters parked on campus.",
            solution: "Developed **WayMate**, a trusted student community mobility platform that connects students needing short-distance rides with peers offering available seats, while also enabling trusted peer-to-peer lending of unused bikes and scooters.",
            featuresHeading: "Key Features",
            features: [
                "Ride Discovery & Ride Offering Workflows",
                "Community Bike & Scooter Lending",
                "Community Credit Wallet System",
                "Trust & Safety Verification Features",
                "REST API Integration & Postman Validation"
            ],
            implementation: "Built a React-based responsive user interface paired with ride-matching workflows, Community Credit Wallet tracking, and Trust & Safety controls. Implemented backend API endpoints, integrated services using json-server, MSW, and client-side localStorage persistence, and performed manual REST API testing with Postman to validate request/response behavior.",
            results: "Won **1st Prize** at the Frontend Technologies Hackathon conducted by the Department of CSE (AI&ML and Data Science), PVPSIT, and deployed live on Vercel for seamless community access."
        },
        {
            slug: "stock-market-analytics",
            caseStudyTag: "CASE STUDY",
            legacyPage: "stock market.html",
            badge: "Machine Learning",
            icon: "ri-line-chart-line",
            title: "Stock Market Analytics & Forecasting Pipeline",
            homeSummary: "Machine learning pipeline for market prediction using feature engineering, visualization, regression models, and forecasting.",
            summary: "Machine learning pipeline for stock market analysis using historical data, feature engineering, visualization, and regression-based forecasting models.",
            tech: ["Python", "Pandas", "Scikit-Learn", "ML"],
            detailTech: ["Python", "Pandas", "NumPy", "Scikit-Learn", "Matplotlib"],
            githubUrl: "https://github.com/KaturiVivekSai/Stock-Market-Prediction",
            liveUrl: "",
            liveLabel: "View Live Project",
            imageUrl: "",
            problem: "Stock market data contains complex patterns influenced by historical trends and market behaviour. The objective was to build a data-driven pipeline that analyses historical stock information and predicts future price movements using machine learning techniques.",
            solution: "Developed an end-to-end machine learning workflow that collects historical market data, performs data preprocessing, creates technical indicators, trains regression models, and evaluates prediction performance.",
            featuresHeading: "Machine Learning Models",
            features: [
                "Linear Regression",
                "Decision Tree Regression",
                "Random Forest Regression"
            ],
            implementation: "The pipeline included feature engineering using moving averages, exponential moving averages, volatility indicators, lag features, and RSI values. Data was split chronologically to maintain real-world forecasting behaviour.",
            results: "The model evaluation was performed using MAE, MSE, RMSE, and R² metrics to measure forecasting performance and understand model reliability. Achieved R² = 0.9910 with MAE = 36.89, RMSE = 51.46, and MSE = 2647.68."
        },
        {
            slug: "smart-campus-navigator",
            caseStudyTag: "CASE STUDY",
            legacyPage: "smart campus navigator.html",
            badge: "Web & Mobile App",
            icon: "ri-map-pin-line",
            title: "Smart Campus Navigator",
            homeSummary: "Navigation system designed to help students locate classrooms, departments, laboratories and campus facilities efficiently.",
            summary: "Campus navigation platform designed to help students locate classrooms, departments, laboratories, and important facilities efficiently.",
            tech: ["HTML", "CSS", "JavaScript", "Responsive UI"],
            detailTech: ["Flutter", "Dart", "HTML5", "CSS3", "JavaScript"],
            githubUrl: "https://github.com/KaturiVivekSai/Smart-Campus-Navigator",
            liveUrl: "https://katuriviveksai.github.io/Smart-Campus-Navigator/",
            liveLabel: "View Live Project",
            imageUrl: "",
            problem: "Students, faculty members, and campus visitors often struggle to locate classrooms, laboratories, departments, offices, libraries, and other campus facilities. Traditional campus maps are difficult to understand and do not provide an interactive navigation experience, resulting in wasted time and confusion.",
            solution: "Developed a Smart Campus Navigator that provides an interactive digital map for the campus. The application enables users to search for buildings, classrooms, departments, laboratories, and essential facilities while offering a simple and user-friendly navigation experience.",
            featuresHeading: "Key Features",
            features: [
                "Interactive Campus Map",
                "Building & Classroom Search",
                "Department Navigation",
                "Responsive User Interface",
                "Quick Facility Access"
            ],
            implementation: "The application was built using modern web technologies with an interactive mapping interface. Campus buildings, classrooms, laboratories, departments, administrative offices, libraries, cafeterias, and parking areas were digitally mapped to improve accessibility. A responsive design ensures seamless usability across desktops, tablets, and mobile devices.",
            results: "Successfully developed a digital navigation solution that improves campus accessibility and enhances the overall user experience. The project demonstrates practical skills in front-end development, responsive web design, user interface engineering, and real-world problem solving for educational institutions."
        },
        {
            slug: "student-management-system",
            caseStudyTag: "CASE STUDY",
            legacyPage: "student management system.html",
            badge: "Full Stack",
            icon: "ri-database-line",
            title: "Student Management System",
            homeSummary: "Complete student information management platform with secure data handling and administrative workflow automation.",
            summary: "Database-driven application to manage student information, records, authentication, and administrative CRUD workflows.",
            tech: ["MySQL", "HTML5", "CSS3", "JavaScript"],
            detailTech: ["HTML5", "CSS3", "JavaScript", "PHP", "MySQL"],
            githubUrl: "https://github.com/KaturiVivekSai/Student-Management-System",
            liveUrl: "",
            liveLabel: "View Live Project",
            imageUrl: "",
            problem: "Educational institutions often rely on manual processes to manage student records, attendance, academic information, and personal details. This leads to data redundancy, inefficient record management, and difficulty in quickly accessing or updating student information.",
            solution: "Developed a Student Management System that centralizes student information in a secure database. The system allows administrators to efficiently add, update, search, delete, and manage student records through a simple and user-friendly web interface.",
            featuresHeading: "Key Features",
            features: [
                "Student Registration",
                "Record Management (CRUD)",
                "Student Search & Filter",
                "Database Integration",
                "Responsive Web Interface"
            ],
            implementation: "The application was developed using PHP and MySQL following a database-driven architecture. Student records are securely stored and retrieved from the database, while HTML, CSS, and JavaScript provide an intuitive user interface. CRUD operations were implemented to efficiently manage student information with real-time updates.",
            results: "Successfully developed a complete student information management system that streamlines academic record management, reduces manual effort, and improves data accessibility. The project demonstrates practical experience in full-stack web development, relational database design, backend programming, and responsive user interface development."
        }
    ],

    education: {
        tag: "ACADEMIC JOURNEY",
        heading: "Education",
        items: [
            {
                date: "2025 – 2028",
                degree: "Bachelor of Technology - Computer Science Engineering",
                institution: "(Data Science) · Prasad V Potluri Siddhartha Institute of Technology",
                description: "Currently pursuing B.Tech in Computer Science Engineering with specialization in Data Science, focusing on software engineering, full-stack development, machine learning, data analytics, and scalable application development.",
                bullets: ["CGPA: 9.51 / 10"]
            },
            {
                date: "2022 - 2025",
                degree: "Diploma in Computer Engineering",
                institution: "Dhanekula Institute of Engineering and Technology",
                description: "Built a strong foundation in programming, databases, computer networks, web technologies, and software development fundamentals.",
                bullets: [
                    "Percentage: 96.49%",
                    "College Rank: 1"
                ]
            }
        ]
    },

    achievements: {
        tag: "RECOGNITION & MILESTONES",
        heading: "Achievements & Prizes",
        subtitle: "Hackathon wins, academic rankings, competitive coding milestones, and supporting honors.",
        highlights: [
            { value: "1st Prize", label: "Frontend Hackathon" },
            { value: "3rd Prize × 2", label: "Gen AI & IIC Hackathons" },
            { value: "Rank 1", label: "Diploma (96.49%)" },
            { value: "100+ & Silver", label: "LeetCode & HackerRank" }
        ],
        items: [
            {
                category: "hackathon",
                categoryLabel: "Hackathon",
                accent: "#fbbf24",
                icon: "ri-trophy-fill",
                badgeIcon: "ri-vip-crown-fill",
                prizeBadge: "1st Prize",
                title: "Frontend Technologies Hackathon – 1st Prize",
                description: "Secured **1st Prize** at the Frontend Technologies Hackathon conducted by the Department of CSE (AI&ML and Data Science), PVPSIT for building **WayMate**—a student-focused community mobility platform for short-distance ride sharing and peer bike/scooter lending across hostel, PG, and campus communities.",
                metaIcon: "ri-car-line",
                metaNote: "Project: WayMate",
                linkUrl: "waymate.html",
                linkLabel: "View Case Study",
                certImg: "",
                certPdf: ""
            },
            {
                category: "hackathon",
                categoryLabel: "Hackathon",
                accent: "#60a5fa",
                icon: "ri-sparkling-2-line",
                badgeIcon: "ri-trophy-line",
                prizeBadge: "3rd Prize",
                title: "12-Hour Generative AI Hackathon – 3rd Prize",
                description: "Secured **3rd Prize** at the 12-Hour Generative AI Hackathon (Sep 2026) hosted by the Department of CSE (AI&ML and Data Science), PVPSIT for developing **AI Court**, an LLM-powered Legal Brief Simplification and Argument Drafting Assistant.",
                metaIcon: "ri-scales-3-line",
                metaNote: "Project: AI Court · Sep 2026",
                linkUrl: "",
                linkLabel: "",
                certImg: "",
                certPdf: ""
            },
            {
                category: "hackathon",
                categoryLabel: "Hackathon",
                accent: "#f59e0b",
                icon: "ri-heart-pulse-line",
                badgeIcon: "ri-trophy-line",
                prizeBadge: "3rd Prize",
                title: "IIC Idea to Impact Hackathon – 3rd Prize",
                description: "Secured **3rd Prize** at the Institution's Innovation Council (IIC) Project Competition at PVPSIT for developing **Health Vault**, a digital healthcare management solution.",
                metaIcon: "ri-gift-line",
                metaNote: "Project: Health Vault",
                linkUrl: "",
                linkLabel: "",
                certImg: "",
                certPdf: ""
            },
            {
                category: "academic",
                categoryLabel: "Academic",
                accent: "#a78bfa",
                icon: "ri-medal-line",
                badgeIcon: "ri-vip-crown-line",
                prizeBadge: "College Rank 1",
                title: "Diploma Computer Engineering – Rank 1",
                description: "Secured first rank in Diploma Computer Engineering at Dhanekula Institute of Engineering and Technology with **96.49%** overall academic aggregate.",
                metaIcon: "ri-award-line",
                metaNote: "Prize: Merit Distinction & Topper Honor",
                linkUrl: "",
                linkLabel: "",
                certImg: "",
                certPdf: ""
            },
            {
                category: "coding",
                categoryLabel: "Coding",
                accent: "#10b981",
                icon: "ri-code-line",
                badgeIcon: "ri-fire-line",
                prizeBadge: "100+ Problems",
                title: "LeetCode Algorithmic Problem Solving",
                description: "Solved **100+ Data Structures and Algorithms** problems on LeetCode focused on arrays, strings, recursion, dynamic patterns, and algorithmic efficiency.",
                metaIcon: "ri-terminal-line",
                metaNote: "Focus: Data Structures & Algorithms",
                linkUrl: "",
                linkLabel: "",
                certImg: "",
                certPdf: ""
            },
            {
                category: "coding",
                categoryLabel: "Coding",
                accent: "#94a3b8",
                icon: "ri-terminal-box-line",
                badgeIcon: "ri-shield-star-line",
                prizeBadge: "Silver Badge",
                title: "HackerRank Silver Badge & Java (Basic)",
                description: "Earned the **Silver Badge** in Problem Solving on HackerRank and obtained the **HackerRank Java (Basic) Certification** through consistent coding practice.",
                metaIcon: "ri-verified-badge-line",
                metaNote: "Recognition: Silver Badge & Java Certified",
                linkUrl: "",
                linkLabel: "",
                certImg: "",
                certPdf: ""
            }
        ]
    },

    certifications: {
        tag: "VERIFIED CREDENTIALS",
        heading: "Certifications",
        subtitle: "Click any certificate thumbnail or \"View Certificate\" to inspect it, or use \"Verify Credential\" to validate directly with the issuing provider.",
        items: [
            {
                issuer: "Microsoft Certified",
                issuerIcon: "ri-microsoft-fill",
                date: "Aug 2026 – Aug 2027",
                title: "Microsoft Certified: Fabric Data Engineer Associate",
                serial: "Credential ID: 5905E8DA2299B170 · Issued Aug 2026 · Expires Aug 2027",
                imgUrl: "assets/certificate-images/microsoft-fabric-data-engineer-associate.png",
                pdfUrl: "assets/certificates/microsoft-fabric-data-engineer-associate.pdf",
                verifyUrl: "https://learn.microsoft.com/api/credentials/share/en-us/VivekSaiKaturi-4493/5905E8DA2299B170?sharingId=BB631DC5F3EB0562",
                verifyLabel: "Verify Credential"
            },
            {
                issuer: "Infosys Springboard",
                issuerIcon: "ri-award-line",
                date: "Sep 2026",
                title: "Machine Learning Foundation",
                serial: "Issued: Sep 22, 2026 · Verify via QR / Wingspan",
                imgUrl: "assets/certificate-images/infosys-machine-learning-foundation.png",
                pdfUrl: "assets/certificates/infosys-machine-learning-foundation.pdf",
                verifyUrl: "https://verify.onwingspan.com/",
                verifyLabel: "Verify Portal"
            },
            {
                issuer: "AWS Academy",
                issuerIcon: "ri-amazon-fill",
                date: "Mar 2026 · 20 Hours",
                title: "AWS Academy Graduate – Cloud Foundations",
                serial: "Issued: 03/05/2026 · Credly Digital Badge",
                imgUrl: "assets/certificate-images/aws-cloud-foundations.png",
                pdfUrl: "assets/certificates/aws-cloud-foundations.pdf",
                verifyUrl: "https://www.credly.com/go/J41xzDIk",
                verifyLabel: "Verify Credential"
            },
            {
                issuer: "AWS Academy",
                issuerIcon: "ri-amazon-fill",
                date: "Mar 2026 · 40 Hours",
                title: "AWS Academy Graduate – Data Engineering",
                serial: "Issued: 03/05/2026 · Credly Digital Badge",
                imgUrl: "assets/certificate-images/aws-data-engineering.png",
                pdfUrl: "assets/certificates/aws-data-engineering.pdf",
                verifyUrl: "https://www.credly.com/go/evzJWH6E",
                verifyLabel: "Verify Credential"
            },
            {
                issuer: "AWS Academy",
                issuerIcon: "ri-amazon-fill",
                date: "Mar 2026 · 12 Hours",
                title: "AWS Academy Graduate – Generative AI Foundations",
                serial: "Issued: Mar 05, 2026 · Credly Digital Badge",
                imgUrl: "assets/certificate-images/aws-generative-ai.png",
                pdfUrl: "assets/certificates/aws-generative-ai.pdf",
                verifyUrl: "https://www.credly.com/badges/df83da37-baf7-4d79-b7ce-4a15c937f1f7",
                verifyLabel: "Verify Credential"
            },
            {
                issuer: "HP LIFE",
                issuerIcon: "ri-sparkling-line",
                date: "Feb 2026",
                title: "Critical Thinking in the AI Era",
                serial: "Serial: bffb9729-01b8-4a97-8d54-26d986a6756b",
                imgUrl: "assets/certificate-images/critical%20thinking%20in%20ai%20era.png",
                pdfUrl: "assets/certificates/critical%20thinking%20in%20ai%20era.pdf",
                verifyUrl: "https://www.life-global.org/certificate/bffb9729-01b8-4a97-8d54-26d986a6756b",
                verifyLabel: "Verify Credential"
            },
            {
                issuer: "Infosys Springboard",
                issuerIcon: "ri-award-line",
                date: "Nov 2024",
                title: "Programming in C",
                serial: "Issued: Nov 23, 2024 · Verify via QR / Wingspan",
                imgUrl: "assets/certificate-images/infosys-c.png",
                pdfUrl: "assets/certificates/infosys-c.pdf",
                verifyUrl: "https://verify.onwingspan.com/",
                verifyLabel: "Verify Portal"
            },
            {
                issuer: "Infosys Springboard",
                issuerIcon: "ri-award-line",
                date: "Jul 2024",
                title: "Networking and Web Technologies",
                serial: "Issued: Jul 31, 2024 · Verify via QR / Wingspan",
                imgUrl: "assets/certificate-images/infosys-networking.png",
                pdfUrl: "assets/certificates/infosys-networking.pdf",
                verifyUrl: "https://verify.onwingspan.com/",
                verifyLabel: "Verify Portal"
            }
        ]
    },

    contact: {
        tag: "GET IN TOUCH",
        heading: "Let's Build Something Together",
        introText: "I'm always open to Software Engineering opportunities, internships, collaborations, hackathons, and interesting technology discussions. Feel free to connect through any of the platforms below.",
        email: "katuriviveksai@gmail.com",
        phone: "+91 90142 85569",
        linkedinLabel: "linkedin.com/in/vivek-sai-katuri-3129bb2b1",
        linkedinUrl: "https://www.linkedin.com/in/vivek-sai-katuri-3129bb2b1/",
        githubLabel: "github.com/KaturiVivekSai",
        githubUrl: "https://github.com/KaturiVivekSai",
        location: "Vijayawada, Andhra Pradesh, India"
    }
};
