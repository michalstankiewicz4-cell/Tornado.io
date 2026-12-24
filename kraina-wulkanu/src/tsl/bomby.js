/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, vec3, float, struct, vec4, bool, mod, select, floor, add, mul, pow, sin, mix, sqrt, cos, If, Loop, sub, length, max, min } from 'three/tsl';
import { uTm, uVP, uO, uRes, uPix, uLk } from '../dane.js';
import { h2 } from './szum.js';
import { VO, hgt } from './teren.js';


export const rn = /*@__PURE__*/ Fn( ( [ i, s ] ) => {

	return h2( vec2( i.mul( .731 ).add( 3. ), s.mul( 7.77 ).add( i.mul( .0113 ) ) ) );

}, { i: 'float', s: 'float', return: 'float' } );

export const pos = /*@__PURE__*/ Fn( ( [ a, v, t ] ) => {

	return a.add( v.mul( t ) ).add( vec3( 0.93937 * 4., 0.34290 * 4., float( - 4.905 ).mul( t ) ).mul( t ).mul( vec2( .02, 1. ).xxy ) );

}, { a: 'vec3', v: 'vec3', t: 'float', return: 'vec3' } );

export const Bv = struct( {
	pos: 'vec4',
	Q: 'vec2',
	C: 'vec3'
}, 'Bv' );

export const bombaV = /*@__PURE__*/ Fn( ( [ iid, q ] ) => {

	const i = float( iid ).toVar();
	const r_ = Bv().toVar();
	r_.get( 'pos' ).assign( vec4( 2., 2., 2., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'C' ).assign( vec3( 0. ) );
	const fl = bool( mod( i, 5. ).lessThan( 1. ) ).toVar();
	const life = float( select( fl, 17., 34. ) ).toVar();
	const ph = float( rn( i, 1. ).mul( life ) ).toVar();
	const c = float( floor( uTm.add( ph ).div( life ) ) ).toVar(), t = float( mod( uTm.add( ph ), life ) ).toVar();
	const s = float( c.mul( 1.7 ) ).toVar();
	const born = float( uTm.sub( t ) ).toVar();
	const pul = float( add( .45, mul( .55, pow( add( .5, mul( .5, sin( born.mul( .9 ).add( mul( 2., sin( born.mul( .23 ) ) ) ) ) ) ), 2. ) ) ) ).toVar();
	const a = float( rn( i, add( 2., s ) ).mul( 6.2831853 ) ).toVar(), sp = float( select( fl, add( 24., mul( 26., rn( i, add( 3., s ) ) ) ), add( 48., mul( 88., pow( rn( i, add( 3., s ) ), 1.6 ) ) ).mul( mix( .62, 1.05, pul ) ) ) ).toVar(), tl_ = float( select( fl, .30, .34 ).mul( sqrt( rn( i, add( 4., s ) ) ) ) ).toVar();
	const v = vec3( vec3( vec2( cos( a ), sin( a ) ).mul( sin( tl_ ) ), cos( tl_ ) ).mul( sp ) ).toVar();
	const o = vec3( select( fl, vec3( 10550., 6950., 0. ), vec3( VO, 3155. ) ) ).toVar();
	o.xy.addAssign( vec2( rn( i, add( 5., s ) ), rn( i, add( 6., s ) ) ).sub( .5 ).mul( select( fl, 60., 90. ) ) );

	If( fl, () => {

		o.z.assign( hgt( o.xy, 1. ).add( 2. ) );

	} );

	const ta = float( v.z.div( 9.81 ) ).toVar();
	const A = float( ta ).toVar(), B = float( life ).toVar();
	const gt = float( t ).toVar();
	const p = vec3( pos( o, v, t ) ).toVar();

	If( t.greaterThan( ta ).and( p.z.lessThan( hgt( p.xy, 1. ).add( 1. ) ) ), () => {

		B.assign( t );

		Loop( { start: 0, end: 11, name: 'k' }, () => {

			const m = float( mul( .5, A.add( B ) ) ).toVar();
			const e = vec3( pos( o, v, m ) ).toVar();

			If( e.z.lessThan( hgt( e.xy, 1. ).add( 1. ) ), () => {

				B.assign( m );

			} ).Else( () => {

				A.assign( m );

			} );

		} );

		gt.assign( B );
		p.assign( pos( o, v, gt ) );

	} );

	const cool = float( sub( 1.12, mul( .024, t ) ).sub( mul( .05, t.sub( gt ) ) ) ).toVar();
	const sz = float( select( fl, 1.1, 1.8 ).add( select( fl, 2.2, 4.6 ).mul( pow( rn( i, add( 7., s ) ), 3. ) ) ) ).toVar();
	const vv = vec3( select( gt.lessThan( t ), vec3( 0. ), v.sub( vec3( 0., 0., mul( 9.81, t ) ) ) ) ).toVar();
	const g = vec4( uVP.mul( vec4( p.sub( uO ), 1. ) ) ).toVar(), g2 = vec4( uVP.mul( vec4( p.sub( vv.mul( .045 ) ).sub( uO ), 1. ) ) ).toVar();
	const ax = vec2( g.xy.div( g.w ).sub( g2.xy.div( g2.w ) ).mul( uRes ).mul( .5 ) ).toVar();
	const L = float( length( ax ) ).toVar();
	const dr = vec2( select( L.greaterThan( .01 ), ax.div( L ), vec2( 1., 0. ) ) ).toVar();
	const px = float( sz.div( g.w.mul( uPix ) ) ).toVar(), r = float( max( px, .75 ) ).toVar();
	const sc = vec2( dr.mul( q.x.mul( r.add( L.mul( .5 ) ) ).sub( L.mul( .5 ) ) ).add( vec2( dr.y.negate(), dr.x ).mul( q.y ).mul( r ) ) ).toVar();
	const x = float( max( cool, 0. ) ).toVar();
	r_.get( 'C' ).assign( vec3( 1., mul( .27, pow( x, .6 ) ), mul( .04, x ).mul( x ) ).mul( x ).mul( x ).mul( x ).mul( 3.2 ).mul( min( px.mul( px ).div( r.mul( r ) ).mul( r.div( r.add( L.mul( .35 ) ) ) ).add( .02 ), 1. ) ).mul( uLk ).mul( select( gt.lessThan( t ), .8, 1. ) ) );

	If( g.w.lessThan( 1. ).or( x.lessThan( .28 ) ).or( uLk.lessThanEqual( 0. ) ), () => {

		return r_;

	} );

	r_.get( 'pos' ).assign( vec4( g.xy.add( sc.div( uRes ).mul( 2. ).mul( g.w ) ), g.z, g.w ) );

	return r_;

}, { iid: 'int', q: 'vec2', return: 'Bv' } );
