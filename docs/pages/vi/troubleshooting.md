---
title: Khắc phục sự cố: lỗi kết nối và phát | Kepuli-TV
description: Kết nối không thành công, kênh không phát hay hình bị giật? Ý nghĩa các thông báo của Kepuli-TV, nguyên nhân thường gặp và nên thử gì trước.
alt: Kepuli-TV đang phát một kênh trực tiếp bên cạnh danh sách kênh
---

# Khắc phục sự cố

Các thông báo trong Kepuli-TV nghĩa là gì, thường do đâu và nên thử gì, khả năng
cao nhất xếp trước. Phần lớn sự cố đến từ địa chỉ, quyền của trình duyệt hoặc
máy chủ của nhà cung cấp.

## Kết nối không thành công: tôi kiểm tra gì trước?

1. **Dán, đừng gõ.** Sao chép toàn bộ địa chỉ từ tin nhắn của nhà cung cấp, từ
   `http` đến cuối. Kepuli-TV dựa vào đó để biết đây là loại kết nối nào.
2. **Cấp quyền truy cập.** Trình duyệt hỏi Kepuli-TV có được kết nối tới máy chủ
   của nhà cung cấp hay không. Không chọn **Cho phép** thì không tải được gì.
3. **Tắt VPN**, hoặc bật lên, rồi thử lại. Một số nhà cung cấp từ chối kết nối
   qua VPN, số khác chỉ hoạt động từ một số quốc gia.
4. **Thử đúng thông tin đó trên trình phát hoặc thiết bị khác.** Nếu ở đó cũng
   không được thì lỗi nằm ở tài khoản hoặc máy chủ, và nhà cung cấp có thể giúp.

## “Máy chủ không trả lời”

Hoàn toàn không kết nối được tới máy chủ. Các nguyên nhân thường gặp:

- gõ sai địa chỉ hoặc cổng, hoặc dùng `https` trong khi nhà cung cấp dùng
  `http`, hay ngược lại
- trình duyệt chưa được phép kết nối tới máy chủ: khi đó thông báo sẽ nói rõ, và
  **Cấp quyền truy cập** là nút đầu tiên
- VPN, tường lửa, bộ lọc DNS hoặc nhà mạng của bạn chặn máy chủ
- máy chủ của nhà cung cấp đang ngừng hoạt động: hãy thử lại sau vài phút

## “Máy chủ không chấp nhận tên người dùng và mật khẩu này”

Sao chép lại tên người dùng và mật khẩu từ tin nhắn của nhà cung cấp: chữ hoa và
chữ thường đều có ý nghĩa, và khoảng trắng ở cuối rất dễ bị sao chép theo. Nếu
đã đúng, hãy hỏi nhà cung cấp xem tài khoản có còn hoạt động không. Nếu gói thuê
bao đã hết hạn, bạn sẽ được báo kèm ngày hết hạn.

## “Máy chủ từ chối truy cập”

Máy chủ có trả lời nhưng không cho qua gì cả. Thường là do chặn theo quốc gia,
VPN, hoặc thử quá nhiều lần trong thời gian ngắn. Hãy thử khi tắt VPN hoặc đi
qua quốc gia khác, đợi vài phút, và hỏi nhà cung cấp nên dùng địa chỉ nào ở nơi
bạn đang ở.

Một số máy chủ cũng chỉ cho qua những trình phát mà chúng biết. Nếu nhà cung cấp
bảo bạn dùng một **User-Agent** nhất định, hãy nhập nó trong cài đặt kết nối, ở
mục **Cài đặt nâng cao** (từ phiên bản 1.22.0).

## “Địa chỉ này không phản hồi như máy chủ Xtream Codes”

Địa chỉ có dẫn tới đâu đó, nhưng không phải máy chủ Xtream Codes. Hãy kiểm tra
máy chủ và cổng. Nếu nhà cung cấp đã đưa cho bạn địa chỉ danh sách phát, hãy
chọn **Địa chỉ danh sách phát (M3U)** và dán toàn bộ địa chỉ vào đó. Từ phiên
bản 1.21.0, tài khoản mới mà máy chủ chỉ có danh sách phát sẽ tự kết nối qua
danh sách đó. Xem [Xtream Codes](/xtream-codes-player/) và
[danh sách phát M3U](/m3u-playlist-player/).

## “Địa chỉ không trả về danh sách phát M3U”

Máy chủ gửi về một trang web hoặc thông báo lỗi thay vì danh sách phát: thường
là trang đăng nhập, thông báo tài khoản hết hạn, hoặc do địa chỉ bị cắt cụt. Hãy
mở địa chỉ trong một thẻ trình duyệt. Danh sách phát sẽ được lưu thành tệp hoặc
hiện dưới dạng văn bản bắt đầu bằng `#EXTM3U`; nếu hiện ra một trang web thì bạn
cần xin nhà cung cấp một địa chỉ khác.

## Cổng Stalker không kết nối được

Kiểm tra địa chỉ cổng có đúng là địa chỉ nhà cung cấp đã đưa (thường kết thúc
bằng `/c/`), và địa chỉ MAC có đúng là địa chỉ đã đăng ký cho gói của bạn. Một
địa chỉ MAC thường chỉ dùng được trên một thiết bị tại một thời điểm. Xem
[cổng Stalker](/stalker-portal-player/).

## Tôi có loại kết nối nào?

- Một địa chỉ dài có chứa `username=` và `password=`: hãy dán nguyên như vậy.
- Máy chủ, tên người dùng và mật khẩu riêng rẽ: **Máy chủ và thông tin đăng nhập
  (Xtream Codes)**.
- Một địa chỉ kết thúc bằng `.m3u` hoặc `.m3u8`, hoặc một tệp: **Địa chỉ danh
  sách phát (M3U)**.
- Địa chỉ cổng và địa chỉ MAC: **Cổng Stalker (địa chỉ MAC)**.

Nếu bạn không có thứ nào trong số này, trước hết bạn cần một gói thuê bao hoặc
một danh sách phát: Kepuli-TV chỉ là trình phát và không kèm kênh nào. Dịch vụ
chỉ có ứng dụng hoặc trang web riêng thì không thêm vào được.

## Danh sách tải được nhưng một kênh không phát

- **Thử kênh khác.** Nếu chỉ một kênh bị lỗi, có lẽ kênh đó đang ngừng ở phía
  nhà cung cấp.
- **“Cần cấp quyền”** nghĩa là luồng phát đến từ máy chủ khác: chọn **Cấp quyền
  truy cập**, hoặc **Cho phép mọi địa chỉ** khi kênh chuyển bạn sang một máy chủ
  mà trình duyệt không cho biết tên.
- **Đổi chế độ phát** bên dưới hình từ **Tự động** sang **TS** hoặc **HLS**.
- **Đóng các thiết bị khác.** Nhiều gói thuê bao chỉ cho một kết nối tại một
  thời điểm.
- **“Hiện không có chương trình phát sóng”** nghĩa là nhà cung cấp gửi một thông
  báo hoặc đoạn phim ngắn thay cho kênh, chẳng hạn vì kênh không được chiếu ở
  quốc gia của bạn.

## Hình bị giật hoặc đứng

Nếu kênh có nhiều kích cỡ, hãy chọn hình nhỏ hơn ở cạnh chế độ phát. Thử dùng
dây mạng hoặc ngồi gần bộ định tuyến hơn, và xem kênh vào lúc vắng hơn: máy chủ
của nhà cung cấp thường đông nhất vào buổi tối. Trong cài đặt của trình duyệt,
hãy xem tăng tốc đồ họa đã bật chưa. Tùy chọn **Hiện thống kê luồng trên hình**
trong phần cài đặt cho biết độ phân giải và tốc độ bit.

## Phim không có tiếng hoặc không phát

Trình duyệt không phát được mọi định dạng. Kepuli-TV tự mở tệp MKV và giải mã âm
thanh AC-3, E-AC-3 và DTS, nhưng vài tệp vượt quá khả năng đó: menu ☰ bên dưới
hình sẽ chuyển chúng sang VLC. Xem
[MKV trong trình duyệt](/mkv-player-browser/).

## Danh sách đã cũ hoặc thiếu nội dung

Trong **Cài đặt › Tài khoản và dữ liệu**, mở **Quản lý dữ liệu đã lưu** rồi chọn
**Làm mới danh sách**. Thể loại bạn đã ẩn vẫn bị ẩn cho đến khi bạn hiện lại.

## Không cách nào ở trên giúp được

Hãy viết cho [contact@kepuli.tv](mailto:contact@kepuli.tv) hoặc mở một
[issue trên GitHub](https://github.com/BigTimeSam/kepuli-tv/issues). Cho chúng
tôi biết trình duyệt hoặc thiết bị của bạn, phiên bản Kepuli-TV, loại kết nối và
thông báo bạn thấy. Đừng ghi tên người dùng, mật khẩu hay bất kỳ địa chỉ nào có
chứa chúng.
