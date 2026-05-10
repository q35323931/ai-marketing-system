import sqlite3
conn = sqlite3.connect('dev.db')
cursor = conn.cursor()
cursor.execute('SELECT id, topic, content FROM ContentHistory WHERE id = 20')
row = cursor.fetchone()
if row:
    # Save to file
    with open('generated-content.txt', 'w', encoding='utf-8') as f:
        f.write(f"ID: {row[0]}\n")
        f.write(f"Topic: {row[1]}\n\n")
        f.write(f"Content:\n{'='*50}\n")
        f.write(row[2])
        f.write(f"\n{'='*50}\n")
    print("Saved to generated-content.txt")
else:
    print("Not found")
conn.close()