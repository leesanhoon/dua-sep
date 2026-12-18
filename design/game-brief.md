# Đưa Sếp Đi Họp — game brief

**Pitch:** Bạn chạy xe máy chở sếp. Nhìn từ trên xuống, điện thoại cầm dọc. Vừa né xe, vừa ôm cua, vừa giữ sếp ngồi yên trên yên sau.

## Điều khiển
- ← → (A/D) lái. Cũng là cách giữ sếp: sếp nghiêng bên nào thì lách xe về bên đó để đỡ.
- ↓ / Space phanh (xe tự ga tới tốc độ tối đa).
- M: xem lại bản đồ (map Thưởng Tết, mất 4 giây). P tạm dừng, N tắt tiếng.
- Điện thoại: 3 nút dưới màn hình (◀ PHANH ▶).

## Cơ chế thăng bằng
Thanh "SẾP" từ −1 tới +1. Mỗi gia tốc ngang của xe (ôm cua, lách xe, đập lề) đẩy sếp nghiêng ngược chiều. Sếp tự bám lại (lò xo có giảm chấn), nhưng ôm cua gắt ở tốc độ cao + lách xe sai nhịp sẽ cộng dồn. |nghiêng| ≥ 1 → sếp văng, thua. Ổ gà đá sếp một cú ngẫu nhiên.

## Map
1. **Siêu Khó – Đèo Địa Ngục:** đường đèo một bên vách núi, một bên vực. Xe tải/xe khách ngược chiều ở làn trái, xe tải chậm ở làn phải buộc vượt, đá lở, ổ gà. Cua gắt dần. Phải tới Phòng Họp trong 70 giây.
2. **Giải Cứu Thưởng Tết:** phố Tết một chiều, 7 ngã ba. Trước khi chạy xem tờ lộ trình (tên đường đúng ở mỗi ngã). Rẽ sai gặp ngõ cụt: mất 6 giây + quay lại trước ngã ba. 90 giây tới Ngân hàng.

Thua khi: sếp văng, tông xe/đá/dải phân cách, hết giờ.

## Nhìn
Vẽ hoàn toàn bằng code trên canvas: đèo có vực mờ sương (cây dưới thung lũng trôi chậm hơn — chiều sâu), vách đá, lan can trắng đỏ. Phố Tết: mái nhà nhìn từ trên, bồn nước inox, cây mai vàng, dây lồng đèn đỏ ngang đường, ngân hàng cuối đường. Sếp hói, đeo kính, cà vạt đỏ, nghiêng ngả theo thanh thăng bằng.

## Mục tiêu độ khó
Người chơi thường thắng dưới 5%. Bot đơn giản phải thua; bot tốt có thể thắng (chứng minh map qua được).

## Tránh
Không dùng tên/nhân vật của game thương mại nào. Không emoji trong canvas.
