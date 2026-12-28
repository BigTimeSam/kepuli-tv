---
title: Câu hỏi và trả lời | Kepuli-TV – Trình phát IPTV
description: Kepuli-TV có miễn phí không? Có kèm kênh không? Có chạy trên Android và iPhone không? Trả lời ngắn gọn về trình phát IPTV cho Chrome, Firefox, Edge và Android.
alt: Kepuli-TV đang phát một kênh trực tiếp bên cạnh danh sách kênh
---

# Câu hỏi và trả lời

Trả lời ngắn gọn về Kepuli-TV, trình phát IPTV miễn phí cho Chrome, Firefox,
Edge và Android, kèm liên kết đến trang có các bước thực hiện.

## Kepuli-TV có miễn phí không?

Có. Kepuli-TV miễn phí và mã nguồn mở theo giấy phép MIT. Không cần tài khoản
với chúng tôi, không có bản trả phí, và trình phát không gửi gì cho chúng tôi.

## Kepuli-TV có kèm kênh không?

Không. Đây chỉ là trình phát. Nó không kèm kênh, danh sách phát hay nội dung
nào và không phát gì cho đến khi bạn thêm tài khoản hoặc danh sách phát từ
nhà cung cấp của riêng bạn. Chúng tôi không bán, không cung cấp và không
giới thiệu gói IPTV nào.

## Kepuli-TV chạy trên trình duyệt nào?

Google Chrome 116 trở lên, Mozilla Firefox 130 trở lên và Microsoft Edge trên
máy tính, Firefox cho Android 142 trở lên, và Orion trên iPhone. Xem
[Chrome](/iptv-player-chrome/), [Firefox](/iptv-player-firefox/),
[Android](/iptv-player-android/) và [iPhone](/iptv-player-iphone/).

## Kepuli-TV có liên kết với nhà cung cấp IPTV nào không?

Không, và cũng không liên kết với công ty nào khác: đây là một dự án độc lập.
Chỉ dùng cho nội dung bạn có quyền xem.

## Có chạy trên Android không?

Có. Kepuli-TV có ứng dụng riêng cho điện thoại và máy tính bảng Android, đang
thử nghiệm trên Google Play: tham gia thử nghiệm chỉ mất ba bước, có ở [trang
ứng dụng Android](/iptv-app-android/). Kepuli-TV cũng chạy trong [Firefox cho
Android](/iptv-player-android/). Chrome cho Android không cài tiện ích mở
rộng.

## Có chạy trên Android TV và Google TV không?

Có, vẫn là [ứng dụng Android](/iptv-app-android/) đó, dùng bằng điều khiển từ
xa. Bạn tham gia thử nghiệm trên điện thoại hoặc máy tính, rồi cài ứng dụng từ
Cửa hàng Play của chính TV.

## Có chạy trên iPhone không?

Có, trong trình duyệt Orion, vốn cài được tiện ích của Firefox trên iOS.
Safari thì không. Các bước có ở [trang iPhone](/iptv-player-iphone/). Ứng dụng
riêng cho iPhone và iPad sắp ra mắt.

## Làm sao để thêm danh sách phát M3U?

Dán địa chỉ của nó vào ô đầu tiên, hoặc chọn tệp, rồi nhấn **Kết nối**. Xem
[Danh sách phát M3U](/m3u-playlist-player/).

## Làm sao để kết nối bằng Xtream Codes?

Dán địa chỉ nhà cung cấp gửi, hoặc nhập máy chủ, tên người dùng và mật khẩu.
Xem [Xtream Codes](/xtream-codes-player/).

## Có hỗ trợ cổng Stalker và địa chỉ MAC không?

Có: địa chỉ của cổng và địa chỉ MAC đã đăng ký cho gói của chính bạn. Xem
[Cổng Stalker](/stalker-portal-player/).

## "Máy chủ của nhà cung cấp được cấu hình sai": nghĩa là gì? {#https}

Bạn đã nhập một địa chỉ bắt đầu bằng `http://`, nhưng kết nối bị chuyển sang
`https://`, và máy chủ không trả lời ở đó. Nguyên nhân không phải là tên người
dùng hay mật khẩu của bạn, và lỗi không nằm ở Kepuli-TV.

**Một ví dụ.** Nhà cung cấp cho bạn địa chỉ `http://tv.panel.example.com`. Máy
chủ trả lời ở đó, nhưng cài đặt của tên miền (DNS) có một bản ghi HTTPS yêu cầu
trình duyệt dùng HTTPS. Trình duyệt làm theo và mở
`https://tv.panel.example.com`. Máy chủ không có chứng chỉ hợp lệ cho tên đó,
nên kết nối thất bại trước khi tải được gì.

**Vì sao trình phát khác lại chạy được?** Nhiều trình phát không đọc bản ghi
này và dùng đúng địa chỉ bạn đã nhập. Trình duyệt tuân theo bản ghi, và tiện
ích mở rộng không thể ngăn điều đó. Lỗi cũng có thể lúc có lúc không, vì trình
duyệt không phải lúc nào cũng nhận được bản ghi kịp thời.

**Bạn có thể làm gì?**

- Xin nhà cung cấp một địa chỉ khác. Nhiều nơi có vài địa chỉ.
- Báo cho nhà cung cấp: "Tên miền có bản ghi HTTPS trong DNS, nhưng HTTPS không
  hoạt động trên máy chủ." Họ có thể thêm chứng chỉ hoặc xóa bản ghi.
- Đừng đổi giao thức sang HTTPS trong phần cài đặt: chính nó đang bị lỗi.

## Có lịch phát sóng (EPG) không?

Có, kèm catch-up, tìm chương trình và lời nhắc. Xem
[lịch phát sóng](/iptv-epg-guide/).

## Tôi có xem được phim và phim bộ không?

Có. Phim và phim bộ có thẻ riêng, với ảnh bìa, cốt truyện và vị trí xem
tiếp, và tệp MKV phát ngay trong thẻ. Xem
[MKV trong trình duyệt](/mkv-player-browser/).

## Tôi có cần trình phát đa phương tiện riêng không?

Không. Mọi thứ phát ngay trong Kepuli-TV. Với số ít tệp mà Kepuli-TV không
phát được, menu của trình phát chuyển luồng sang VLC.

## Tôi có ghi hình được không?

Có: kênh đang xem, hoặc một chương trình hẹn trước từ lịch phát sóng. Tính
năng ghi tắt cho đến khi bạn bật trong phần cài đặt, và bản ghi chỉ để dùng
cho riêng bạn.

## Tên người dùng và mật khẩu của tôi được giữ ở đâu?

Trong bộ nhớ của chính trình phát trên thiết bị của bạn. Chúng chỉ đến các máy
tính khác của bạn nếu bạn bật đồng bộ và chọn gồm cả mật khẩu. Xem [chính sách
quyền riêng tư](/privacy/).

## Kepuli-TV có những ngôn ngữ nào?

Ba mươi ngôn ngữ, đổi trong phần cài đặt.

## Có thứ không hoạt động. Tôi hỏi ở đâu?

Trang [Khắc phục sự cố](/troubleshooting/) giải thích các thông báo và
nguyên nhân thường gặp. Nếu vẫn không được, hãy viết cho [contact@kepuli.tv](mailto:contact@kepuli.tv). Nếu gặp lỗi, hãy mở một
[issue trên GitHub](https://github.com/BigTimeSam/kepuli-tv/issues), nêu trình
duyệt hoặc thiết bị và các bước, và đừng đưa thông tin đăng nhập vào.
