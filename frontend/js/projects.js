// Projects with a featuredTool appear first in résumé order and in the terminal.
const projects = [
  {
    title: "Customer Churn Risk Analysis", repo: "Customer-Lifetime-Value-Churn-Risk-Analysis",
    featuredTool: "SQL",
    tags: ["Python", "SQLite", "Matplotlib"], category: "Data Analytics",
    summary: "I combined subscription and support records in SQL and Python to spot customers at risk of leaving and estimate how much revenue was at stake.",
    detail: "I joined customer, subscription, and support records in SQLite and Pandas. In this small sample, 6 of 21 customers churned. I compared plans, examined escalations, and built a rule-based score to flag accounts for follow-up.",
    extra: ["View analysis", "Insights.png"]
  },
  {
    title: "Retail Customer Insight", repo: "Retail-Customer-Insight",
    featuredTool: "Power BI",
    tags: ["Python", "PostgreSQL", "Power BI"], category: "Data Analytics",
    summary: "I built a Power BI dashboard that lets users compare sales, buying habits, and product performance across customer groups.",
    detail: "Which products bring customers back? I explored purchases in Python, used PostgreSQL to group shoppers by buying patterns, and built a Power BI dashboard to compare customer segments and product performance.",
    extra: ["View dashboard", "customer%20_retail_insight_dashboard_image.png"]
  },
  {
    title: "Heart Disease Analysis", repo: "heart-disease-analysis",
    featuredTool: "Python",
    tags: ["Python", "Pandas", "Seaborn"], category: "Data Analytics",
    summary: "I cleaned clinical records with Pandas and NumPy, then plotted how age, cholesterol, and blood pressure varied with heart disease status.",
    detail: "I cleaned the records with Pandas and NumPy, then used distribution plots and correlation charts to examine how patient attributes vary across groups in the dataset.",
    extra: ["Open notebook", "heart.ipynb"]
  },
  {
    title: "Cricketlytics", repo: "Cricketlytics",
    tags: ["Python", "Pandas", "Seaborn"], category: "Data Analytics",
    summary: "An exploration of IPL match results, toss decisions, and standout player performances.",
    detail: "How often does the team that wins the toss also win the match? I compared both outcomes across the IPL dataset, then charted team win totals and Player of the Match awards to see who stood out.",
    extra: ["Open notebook", "ipl-eda.ipynb"]
  },
  {
    title: "User Behavior Intelligence", repo: "User-Behavior-Intelligence",
    tags: ["Yelp", "Segmentation", "Sentiment analysis"], category: "Data Analytics",
    summary: "A study plan for comparing occasional reviewers and highly engaged users on Yelp.",
    detail: "This research brief lays out how to use the Yelp Open Dataset to group users by activity and compare review sentiment with star ratings. It defines questions about reviews, tips, and check-ins for future analysis."
  },
  {
    title: "E-commerce Database", repo: "E-commerce-database-design-",
    tags: ["SQL", "Database design"], category: "Data Analytics",
    summary: "A relational store database with queries for revenue, top products, and cancellations.",
    detail: "I linked customer, product, order, line item, and payment tables. The SQL queries calculate total payments, rank products by revenue from delivered orders, and count cancellations.",
    extra: ["Read queries", "Analysis%20Query.sql"]
  },
  {
    title: "Hypothesis Testing", repo: "Hypothesis-Testing-with-Z-Test",
    tags: ["Python", "Statistics", "NumPy"], category: "Data Analytics",
    summary: "A worked Z-test that connects a sample statistic to a decision about a hypothesis.",
    detail: "The notebook walks through a statistical test from the choice of a null hypothesis to the final interpretation. It calculates a Z-score and compares the resulting p-value with the chosen significance level.",
    extra: ["Open notebook", "apply_z-test_using_p-value.ipynb"]
  },
  {
    title: "Insurance Data Preparation", repo: "data-preprocessing-for-csv-file-",
    tags: ["Python", "Pandas", "NumPy"], category: "Data Analytics",
    summary: "A notebook that cleans insurance records and encodes categories for further analysis.",
    detail: "Starting with an insurance CSV, I checked for missing values and transformed categorical fields such as smoking status and region into a format suitable for numerical analysis.",
    extra: ["Open notebook", "data_preprocessing_of_insurance_data.ipynb"]
  },
  {
    title: "Analytics Project Pipeline", repo: "analytics-project-pipeline",
    tags: ["Python", "SQL", "Power BI"], category: "Data Analytics",
    summary: "A visual guide to taking a business question from raw data to a presentation.",
    detail: "This workflow diagram shows where Python data preparation, SQL queries, Power BI dashboards, and written findings fit together in an analytics project.",
    extra: ["View diagram", "EDA.png"]
  },
  {
    title: "HeartBloom", repo: "HeartBloom",
    tags: ["Python", "Turtle", "Generative art"], category: "Creative coding",
    summary: "A rainbow heart animation drawn with parametric curves and Python Turtle.",
    detail: "I used a pair of equations to plot a heart, then drew lines in randomized colors and added stars along the outline. Each run gives the same shape a new palette.",
    extra: ["Open notebook", "heart%20shape.ipynb"]
  },
  {
    title: "PyVault & PyLab", repo: "PyVault_PyLab",
    tags: ["Python", "CLI", "Logging"], category: "Programming",
    summary: "Command-line exercises covering input validation, calculations, and error handling.",
    detail: "A collection of small Python programs for practicing reusable functions. The exercises check user input, calculate discounts, handle arithmetic operations, and log activity.",
    extra: ["Read Python file", "main.py"]
  }
];
