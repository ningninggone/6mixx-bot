# 🐺 Game Ma Sói (Werewolf) - Hướng dẫn sử dụng

## 📋 Tổng quan

Game Ma Sói là một trò chơi xã hội giữa phe Dân làng và phe Sói. Dân làng phải tìm và tiêu diệt tất cả Sói, còn Sói phải tiêu diệt dân làng để chiến thắng.

## 🎮 Cách chơi

### 1. Thiết lập (Admin)

Admin server cần thiết lập category trước khi bắt đầu:

```
m.wwsetup <category_id>
```

**Lưu ý:** Bật Developer Mode trong Discord để copy ID của category.

### 2. Tạo phòng chờ

Bất kỳ ai cũng có thể tạo phòng chơi:

```
m.wwstart
```

Bot sẽ gửi embed phòng chờ với các nút:

- ✅ **Tham gia** - Tham gia phòng
- ❌ **Rời** - Rời khỏi phòng
- ▶️ **Bắt đầu** - Bắt đầu game (chỉ chủ phòng)
- 🗑️ **Hủy** - Hủy phòng (chỉ chủ phòng)

### 3. Bắt đầu game

- Cần tối thiểu **5 người** và tối đa **20 người**
- Chỉ chủ phòng mới bấm nút "Bắt đầu"
- Bot sẽ tự động:
  - Phân chia vai trò ngẫu nhiên
  - Tạo các kênh riêng cho từng vai trò
  - Bắt đầu chu kỳ đêm-ngày

## 🎭 Vai trò

### Phe Dân làng

- **👤 Dân Thường** - Không có kỹ năng đặc biệt
- **🔮 Tiên Tri** - Mỗi đêm soi 1 người để biết họ có phải Sói không
- **🛡️ Bảo Vệ** - Mỗi đêm bảo vệ 1 người khỏi Sói (không thể bảo vệ cùng 1 người 2 đêm liên tiếp)
- **🧙 Phù Thủy** - Có 1 bình cứu và 1 bình độc (mỗi loại dùng 1 lần)
- **🏹 Thợ Săn** - Khi chết có thể bắn 1 người

### Phe Sói

- **🐺 Sói Thường** - Mỗi đêm cùng đàn sói chọn 1 người để giết
- **😴 Sói Gây Mê** - Mỗi đêm chọn 1 người để gây mê (người đó không nói được vào sáng hôm sau)
- **🌙 Sói Nguyền** - Có 1 lần nguyền biến người bị Sói cắn thành Sói

### Vai trò đặc biệt

- **👑 Thị Trưởng** - Được bầu vào sáng ngày đầu tiên, có 2 phiếu biểu quyết

## 🌙 Thứ tự hành động (Đêm)

1. **Bảo Vệ** (30s) - Chọn 1 người để bảo vệ
2. **Tiên Tri** (30s) - Chọn 1 người để soi
3. **Sói Gây Mê** (30s) - Chọn 1 người để gây mê
4. **Đàn Sói** (60s) - Vote chọn 1 người để giết
5. **Sói Nguyền** (30s) - Quyết định nguyền người bị Sói cắn hay không
6. **Phù Thủy** (30s) - Quyết định cứu/độc ai
7. **Thợ Săn** (20s) - Nếu chết, chọn bắn ai

## ☀️ Thứ tự hành động (Ngày)

1. **Bầu Thị Trưởng** (30s) - Nếu chưa có hoặc Thị Trưởng chết
2. **Thảo luận** (120s) - Mọi người thảo luận
3. **Bỏ phiếu treo cổ** (60s) - Vote treo cổ ai
4. **Thị Trưởng quyết định** (30s) - Nếu hòa phiếu

## 🏆 Điều kiện thắng

- **Dân làng thắng**: Tất cả Sói chết
- **Sói thắng**: Số Sói >= Số dân làng

## 📊 Phân bổ vai trò theo số người

| Người | Sói Thường | Sói Gây Mê | Sói Nguyền | Tiên Tri | Bảo Vệ | Phù Thủy | Thợ Săn | Dân Thường |
| ----- | ---------- | ---------- | ---------- | -------- | ------ | -------- | ------- | ---------- |
| 5     | 0          | 1          | 0          | 1        | 0      | 0        | 0       | 3          |
| 6     | 2          | 0          | 0          | 1        | 1      | 0        | 0       | 2          |
| 7     | 2          | 0          | 0          | 1        | 1      | 0        | 0       | 3          |
| 8     | 1          | 1          | 0          | 1        | 1      | 1        | 0       | 3          |
| 9     | 2          | 1          | 0          | 1        | 1      | 1        | 0       | 3          |
| 10    | 2          | 1          | 0          | 1        | 1      | 1        | 1       | 3          |
| 11    | 2          | 1          | 0          | 1        | 1      | 1        | 1       | 4          |
| 12    | 2          | 1          | 1          | 1        | 1      | 1        | 1       | 4          |
| 13    | 2          | 1          | 1          | 1        | 1      | 1        | 1       | 5          |
| 14    | 2          | 1          | 1          | 1        | 1      | 1        | 1       | 6          |
| 15    | 3          | 1          | 1          | 1        | 1      | 1        | 1       | 6          |
| 16    | 3          | 1          | 1          | 1        | 1      | 1        | 1       | 7          |
| 17    | 3          | 1          | 1          | 1        | 1      | 1        | 1       | 8          |
| 18    | 4          | 1          | 1          | 1        | 1      | 1        | 1       | 8          |
| 19    | 4          | 1          | 1          | 1        | 1      | 1        | 1       | 9          |
| 20    | 5          | 1          | 1          | 1        | 1      | 1        | 1       | 9          |

## 📝 Lưu ý quan trọng

1. **Bảo Vệ:**

   - Không thể bảo vệ cùng 1 người 2 đêm liên tiếp
   - Chỉ bảo vệ được khỏi Sói cắn, không bảo vệ được khỏi bình độc

2. **Phù Thủy:**

   - Không thể cứu người bị Sói nguyền (vì họ đã thành Sói, không chết)
   - Có thể dùng cả 2 bình trong cùng 1 đêm

3. **Sói Nguyền:**

   - Chỉ có 1 lần nguyền duy nhất
   - Người bị nguyền sẽ mất hết chức năng và trở thành Sói Thường

4. **Thợ Săn:**

   - Có thể bắn khi bị Sói cắn hoặc bị treo cổ
   - Có 20 giây để quyết định

5. **Thị Trưởng:**
   - Vote của Thị Trưởng tính 2 phiếu
   - Khi hòa phiếu treo cổ, Thị Trưởng quyết định

## 🛠️ Xử lý sự cố

Nếu bot bị lỗi hoặc game bị stuck, liên hệ admin server để:

- Xóa thủ công các kênh đã tạo
- Reset game trong database

## 💡 Tips

- **Dân làng:** Lắng nghe Tiên Tri, bảo vệ vai trò quan trọng
- **Sói:** Hòa nhập vào dân làng, tạo nghi ngờ lẫn nhau
- **Tiên Tri:** Đừng tiết lộ vai trò quá sớm
- **Bảo Vệ:** Đoán người nào có thể bị Sói nhắm
- **Phù Thủy:** Sử dụng bình khôn ngoan, đừng lãng phí

---

**Chúc các bạn chơi vui vẻ! 🐺🌙**
