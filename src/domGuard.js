// Brauzer tarjimoni (Google Translate va boshqa kengaytmalar) sahifa matnini o'zining <font> teglariga
// o'rab qo'yadi. Keyin React o'zi yaratgan matn bo'lagini o'chirmoqchi yoki uning oldiga element qo'ymoqchi
// bo'lganda «Failed to execute 'removeChild' on 'Node'» xatosi chiqadi va butun ilova to'xtab, ekran oqarib
// qoladi. Bu himoya shunday holatda xatoni chiqarmay o'tkazib yuboradi — sahifa ishlashda davom etadi.
// Muammo: https://github.com/facebook/react/issues/11538
if (typeof Node === 'function' && Node.prototype) {
  const removeChild = Node.prototype.removeChild
  Node.prototype.removeChild = function (child) {
    if (child.parentNode !== this) {
      // Tarjimon matnni boshqa joyga ko'chirgan — haqiqiy otasidan olib tashlaymiz
      if (child.parentNode) child.parentNode.removeChild(child)
      return child
    }
    return removeChild.call(this, child)
  }

  const insertBefore = Node.prototype.insertBefore
  Node.prototype.insertBefore = function (newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      // Mo'ljal tugun tarjimon tegiga ko'chgan — oxiriga qo'shamiz
      return insertBefore.call(this, newNode, null)
    }
    return insertBefore.call(this, newNode, referenceNode)
  }
}
